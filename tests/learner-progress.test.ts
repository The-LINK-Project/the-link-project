import mongoose from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Lesson progress sync (lib/actions/learnerProgress.actions.ts), against a
// real mongod (tests/setup.ts).

const clerk = vi.hoisted(() => ({ signedInAs: null as string | null }));

vi.mock("@clerk/nextjs/server", () => ({
    auth: async () => ({ userId: clerk.signedInAs }),
}));

const { saveLearnerProgress, getLearnerProgress } = await import(
    "@/lib/actions/learnerProgress.actions"
);
const { default: LearnerProgress } = await import("@/lib/database/models/learnerProgress.model");
const { default: DeletedUser } = await import("@/lib/database/models/deletedUser.model");
const { mergeOldProgress } = await import("@/lib/progress/mergeOld");

const DAY = 24 * 60 * 60 * 1000;

function lesson(completedAt: string) {
    return { completedAt, runs: 1, bestFirstTry: 3, total: 4 };
}

beforeEach(() => {
    clerk.signedInAs = "user_A";
});

describe("saveLearnerProgress", () => {
    it("keeps syncing for a device whose clock is days fast", async () => {
        // The old check refused the whole save, so one lesson finished on a
        // fast clock stopped this learner's progress reaching the server for good
        const future = new Date(Date.now() + 3 * DAY).toISOString();

        await saveLearnerProgress({
            lessons: { "mrt-basics": lesson(future) },
        });
        await saveLearnerProgress({
            lessons: {
                "mrt-basics": lesson(future),
                "hawker-food": lesson(new Date().toISOString()),
            },
        });

        const stored = await getLearnerProgress();
        expect(Object.keys(stored.lessons).sort()).toEqual([
            "hawker-food",
            "mrt-basics",
        ]);
        const kept = Date.parse(stored.lessons["mrt-basics"].completedAt);
        expect(kept).toBeLessThanOrEqual(Date.now());
    });

    it("keeps a date that's only a little ahead", async () => {
        const ahead = new Date(Date.now() + 60 * 60 * 1000).toISOString();

        await saveLearnerProgress({ lessons: { "mrt-basics": lesson(ahead) } });

        const stored = await getLearnerProgress();
        expect(stored.lessons["mrt-basics"].completedAt).toBe(ahead);
    });

    it("keeps one learner's progress away from another's", async () => {
        await saveLearnerProgress({
            lessons: { "mrt-basics": lesson(new Date().toISOString()) },
        });

        clerk.signedInAs = "user_B";
        expect((await getLearnerProgress()).lessons).toEqual({});
    });

    it("refuses a browser holding somebody else's progress", async () => {
        // A page drawn for A loads A's progress before Clerk's script says who
        // is signed in; by then B may have signed in on this browser
        const mine = { lessons: { "mrt-basics": lesson(new Date().toISOString()) } };
        clerk.signedInAs = "user_B";
        await expect(getLearnerProgress("user_A")).rejects.toThrow("Signed in as somebody else");
        await expect(saveLearnerProgress(mine, "user_A")).rejects.toThrow("Signed in as somebody else");
        expect((await getLearnerProgress("user_B")).lessons).toEqual({});

        clerk.signedInAs = "user_A";
        await saveLearnerProgress(mine, "user_A");
        expect(Object.keys((await getLearnerProgress("user_A")).lessons)).toEqual(["mrt-basics"]);
    });

    it("refuses a signed-out caller", async () => {
        clerk.signedInAs = null;
        await expect(saveLearnerProgress({ lessons: {} })).rejects.toThrow(
            "Not authenticated",
        );
    });
});

// The mobile app's API (apps/api/src/progress.ts in the-link-mobile) reads and
// writes the same documents, so these speak to the collection the way it does:
// with the plain driver, by the names and fields it uses.
describe("progress shared with the mobile app", () => {
    const shared = () => mongoose.connection.getClient().db("link_mobile").collection("progress");

    it("saves where the app's API looks, in the shape it writes", async () => {
        const mrt = lesson(new Date().toISOString());
        await saveLearnerProgress({ lessons: { "mrt-basics": mrt } });

        const stored = await shared().find({}).toArray();
        expect(stored).toHaveLength(1);
        const { _id, updatedAt, ...rest } = stored[0];
        expect(rest).toEqual({ clerkId: "user_A", lessons: { "mrt-basics": mrt }, version: 1 });
        expect(updatedAt).toBeInstanceOf(Date);
        // Nothing goes to this site's own database any more
        expect(
            await mongoose.connection.collection("learnerprogress").countDocuments(),
        ).toBe(0);
    });

    it("shows a lesson finished on the phone, and adds to it without losing it", async () => {
        const phone = lesson("2026-12-01T04:00:00.000Z");
        await shared().insertOne({
            clerkId: "user_A",
            lessons: { "hawker-food": phone },
            updatedAt: new Date(),
            version: 3,
        });

        expect((await getLearnerProgress()).lessons).toEqual({ "hawker-food": phone });

        const saved = await saveLearnerProgress({
            lessons: { "mrt-basics": lesson("2026-12-02T04:00:00.000Z") },
        });
        expect(Object.keys(saved.lessons).sort()).toEqual(["hawker-food", "mrt-basics"]);
        const stored = await shared().findOne({ clerkId: "user_A" });
        expect(stored?.lessons["hawker-food"]).toEqual(phone);
        expect(stored?.version).toBe(4);
    });

    it("takes up a copy from before the app counted its writes", async () => {
        await shared().insertOne({
            clerkId: "user_A",
            lessons: { "hawker-food": lesson("2026-10-01T04:00:00.000Z") },
            updatedAt: new Date(),
        });
        await saveLearnerProgress({ lessons: { "mrt-basics": lesson("2026-12-02T04:00:00.000Z") } });

        const stored = await shared().find({ clerkId: "user_A" }).toArray();
        expect(stored).toHaveLength(1);
        expect(Object.keys(stored[0].lessons).sort()).toEqual(["hawker-food", "mrt-basics"]);
        expect(stored[0].version).toBe(1);
    });

    it("keeps every lesson when laptops and phones save at the same moment", async () => {
        await getLearnerProgress();
        await LearnerProgress.init();
        /** The app's saveProgress, for one lesson: read, merge, write over what was read. */
        async function phoneSaves(id: string) {
            for (;;) {
                const found = await shared().findOne({ clerkId: "user_A" });
                try {
                    await shared().updateOne(
                        { clerkId: "user_A", version: found?.version ?? { $exists: false } },
                        {
                            $set: {
                                lessons: { ...found?.lessons, [id]: lesson("2026-12-01T04:00:00.000Z") },
                                updatedAt: new Date(),
                                version: (found?.version ?? 0) + 1,
                            },
                        },
                        { upsert: true },
                    );
                    return;
                } catch (error) {
                    if ((error as { code?: number }).code !== 11000) throw error;
                }
            }
        }
        for (let round = 0; round < 20; round++) {
            await Promise.all([
                saveLearnerProgress({
                    lessons: { [`web-${round}`]: lesson("2026-12-02T04:00:00.000Z") },
                }),
                phoneSaves(`phone-${round}`),
                phoneSaves(`tablet-${round}`),
            ]);
        }
        expect(Object.keys((await getLearnerProgress()).lessons)).toHaveLength(60);
        expect(await shared().countDocuments()).toBe(1);
    });
});

describe("an account deleted from the app", () => {
    it("cannot have progress written back by a tab still open on the website", async () => {
        const app = mongoose.connection.getClient().db("link_mobile");
        await getLearnerProgress();
        await app.collection("users").insertOne({ clerkId: "user_A", deletedAt: new Date() });

        await expect(
            saveLearnerProgress({ lessons: { "mrt-basics": lesson(new Date().toISOString()) } }),
        ).rejects.toThrow("Not authenticated");
        expect(await app.collection("progress").countDocuments()).toBe(0);
    });
});

describe("mergeOldProgress", () => {
    const old = () => mongoose.connection.collection("learnerprogress");
    const app = (name: string) => mongoose.connection.getClient().db("link_mobile").collection(name);
    const record = (bestFirstTry: number, completedAt = "2026-11-01T04:00:00.000Z") => ({
        completedAt,
        runs: 1,
        bestFirstTry,
        total: 10,
    });

    beforeEach(async () => {
        await getLearnerProgress();
        await old().insertMany([
            // Done on both, better here; and one lesson the phone never had
            { clerkId: "user_both", lessons: { "mrt-basics": record(9), "ai-basics": record(5) } },
            { clerkId: "user_web", lessons: { "hawker-food": record(7) } },
            { clerkId: "user_same", lessons: { "clinic-visit": record(4) } },
            { clerkId: "user_gone_web", lessons: { "mrt-basics": record(1) } },
            { clerkId: "user_gone_app", lessons: { "mrt-basics": record(1) } },
            // Deleted before the site recorded deletions: only Clerk can tell
            { clerkId: "user_unknown", lessons: { "mrt-basics": record(1) } },
            { clerkId: "user_broken", lessons: { "mrt-basics": record(3), "work-safety": { runs: "x" } } },
        ]);
        await app("progress").insertMany([
            {
                clerkId: "user_both",
                lessons: { "mrt-basics": record(6, "2026-12-01T04:00:00.000Z"), supermarket: record(8) },
                version: 2,
            },
            { clerkId: "user_same", lessons: { "clinic-visit": record(4) }, version: 1 },
        ]);
        await DeletedUser.create({ _id: "user_gone_web" });
        await app("users").insertOne({ clerkId: "user_gone_app", deletedAt: new Date() });
    });

    const accountExists = async (clerkId: string) => clerkId !== "user_unknown";
    const expected = {
        learners: 7,
        merged: 3,
        lessonsAdded: 3,
        upToDate: 1,
        deletedAccounts: 2,
        unknownAccounts: 1,
        unreadableLessons: 1,
    };

    it("says what it would do, and writes nothing, on a dry run", async () => {
        const before = await app("progress").find({}).toArray();
        expect(await mergeOldProgress({ apply: false, accountExists })).toEqual(expected);
        expect(await app("progress").find({}).toArray()).toEqual(before);
    });

    it("merges without taking anything away, and leaves the old copy as it was", async () => {
        const before = await old().find({}).toArray();
        expect(await mergeOldProgress({ apply: true, accountExists })).toEqual(expected);

        const lessonsOf = async (clerkId: string) =>
            (await app("progress").findOne({ clerkId }))?.lessons;
        expect(await lessonsOf("user_both")).toEqual({
            "mrt-basics": record(9, "2026-12-01T04:00:00.000Z"),
            "ai-basics": record(5),
            supermarket: record(8),
        });
        expect(await lessonsOf("user_web")).toEqual({ "hawker-food": record(7) });
        expect(await lessonsOf("user_broken")).toEqual({ "mrt-basics": record(3) });
        expect(await lessonsOf("user_gone_web")).toBeUndefined();
        expect(await lessonsOf("user_gone_app")).toBeUndefined();
        expect(await lessonsOf("user_unknown")).toBeUndefined();
        expect(await old().find({}).toArray()).toEqual(before);
    });

    it("changes nothing the second time", async () => {
        await mergeOldProgress({ apply: true, accountExists });
        const once = await app("progress").find({}).toArray();
        expect(await mergeOldProgress({ apply: true, accountExists })).toMatchObject({ merged: 0, upToDate: 4 });
        expect(await app("progress").find({}).toArray()).toEqual(once);
    });
});
