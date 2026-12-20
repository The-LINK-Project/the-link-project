import { beforeEach, describe, expect, it, vi } from "vitest";

// When the browser asks the server for progress (lib/progress/sync.ts).

const server = vi.hoisted(() => ({
    getLearnerProgress: vi.fn(),
    saveLearnerProgress: vi.fn(),
}));
vi.mock("@/lib/actions/learnerProgress.actions", () => server);

// No DOM here: an effect runs at once, and hands back its clean-up
const effects = vi.hoisted(() => ({ cleanUp: undefined as undefined | (() => void) }));
vi.mock("react", async (original) => ({
    ...(await original<typeof import("react")>()),
    useEffect: (effect: () => undefined | (() => void)) => {
        effects.cleanUp = effect();
    },
}));

const onVisibility = new Set<() => void>();
const page = {
    visibilityState: "visible",
    addEventListener: (_type: string, listener: () => void) => onVisibility.add(listener),
    removeEventListener: (_type: string, listener: () => void) => onVisibility.delete(listener),
};
vi.stubGlobal("document", page);
vi.stubGlobal("window", {
    localStorage: { getItem: () => null, setItem: () => {} },
    addEventListener: () => {},
});

const { completeLesson, getProgressData, loadProgress } = await import("@/lib/progress/store");
const { syncProgress, useProgressSync } = await import("@/lib/progress/sync");

function turn(visibilityState: "visible" | "hidden") {
    page.visibilityState = visibilityState;
    onVisibility.forEach((listener) => listener());
}

const onThePhone = {
    lessons: {
        "hawker-food": { completedAt: "2026-12-01T04:00:00.000Z", runs: 1, bestFirstTry: 6, total: 8 },
    },
};

beforeEach(() => {
    server.getLearnerProgress.mockReset().mockResolvedValue({ lessons: {} });
});

describe("a page left open while the learner uses the phone", () => {
    it("shows the phone's lesson when they come back to the tab", async () => {
        loadProgress("user_A");
        useProgressSync(true);
        await syncProgress();
        expect(getProgressData().progress.lessons).toEqual({});

        server.getLearnerProgress.mockClear().mockResolvedValue(onThePhone);
        turn("hidden");
        expect(server.getLearnerProgress).not.toHaveBeenCalled();
        turn("visible");
        await vi.waitFor(() => expect(getProgressData().progress).toEqual(onThePhone));
        expect(server.getLearnerProgress).toHaveBeenCalledTimes(1);
        // The server knew it all already
        expect(server.saveLearnerProgress).not.toHaveBeenCalled();

        effects.cleanUp?.();
        turn("visible");
        expect(server.getLearnerProgress).toHaveBeenCalledTimes(1);
    });
});

describe("a computer whose clock runs days fast", () => {
    it("sends a lesson dated ahead once, not every time they come back to the tab", async () => {
        loadProgress("user_fast");
        // The server keeps its own now in place of a date days ahead
        let stored: { lessons: Record<string, object> } = { lessons: {} };
        server.getLearnerProgress.mockImplementation(async () => stored);
        server.saveLearnerProgress.mockReset().mockImplementation(async (sent: typeof stored) => {
            const now = new Date().toISOString();
            stored = {
                lessons: Object.fromEntries(
                    Object.entries(sent.lessons).map(([id, done]) => [id, { ...done, completedAt: now }]),
                ),
            };
            return stored;
        });

        vi.useFakeTimers({ now: Date.now() + 3 * 24 * 60 * 60 * 1000, toFake: ["Date"] });
        completeLesson("mrt-basics", { firstTryCorrect: 7, total: 9 });
        vi.useRealTimers();
        await syncProgress();
        await syncProgress();
        await syncProgress();

        expect(server.saveLearnerProgress).toHaveBeenCalledTimes(1);
    });
});
