import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/budget/csv";
import { DEFAULT_INPUTS, PRESETS, type BudgetInputs } from "@/lib/budget/defaults";
import {
    assistantInputTokens,
    assistantMessageCost,
    clerkOverage,
    estimate,
    formatMoney,
    learnersTheGrantCovers,
    lookupCost,
    speakingTextCost,
    speakingVoiceCost,
} from "@/lib/budget/model";
import { decodeInputs, encodeInputs } from "@/lib/budget/share";

const inputs = (change: Partial<BudgetInputs> = {}): BudgetInputs => ({ ...DEFAULT_INPUTS, ...change });
const line = (e: ReturnType<typeof estimate>, id: string) => e.lines.find((l) => l.id === id)!;

describe("AI unit costs, worked by hand", () => {
    it("prices a speaking session's thinking and listening at 2027 rates", () => {
        // 8 replies of 1,150 tokens in and 70 out at $1.50 / $7.50 per million
        const drafts = 8 * (1_150 * 1.5 + 70 * 7.5);
        // 7 recordings: 196 text tokens + 6 s × 32 audio tokens in, 20 out
        const transcriptions = 7 * (196 * 1.5 + 6 * 32 * 1.5 + 20 * 7.5);
        // 5% of 8 replies rewritten, each 150 tokens longer to send
        const rewrites = 8 * 0.05 * (1_300 * 1.5 + 70 * 7.5);
        expect(speakingTextCost(inputs())).toBeCloseTo((drafts + transcriptions + rewrites) / 1e6, 10);
        expect(speakingTextCost(inputs())).toBeCloseTo(0.02411, 5);
    });

    it("prices the tutor's voice from seconds of speech", () => {
        // 8 replies × (45 text tokens at $1 + 12 s × 25 audio tokens at $12), plus 5%
        const expected = (8 * (45 * 1 + 12 * 25 * 12) * 1.05) / 1e6;
        expect(speakingVoiceCost(inputs(), "gemini-3.8-flash-lite-tts")).toBeCloseTo(expected, 10);
        // The fallback voice's audio is half as dear again
        expect(speakingVoiceCost(inputs(), "gemini-3.8-flash-tts")).toBeCloseTo(
            (8 * (45 * 1 + 12 * 25 * 18) * 1.05) / 1e6,
            10,
        );
    });

    it("halves the 3.8 prices before 1 January 2027", () => {
        const intro = inputs({ period: "intro" });
        expect(speakingTextCost(intro)).toBeCloseTo(speakingTextCost(inputs()) / 2, 10);
        expect(speakingVoiceCost(intro, "gemini-3.8-flash-lite-tts")).toBeCloseTo(
            speakingVoiceCost(inputs(), "gemini-3.8-flash-lite-tts") / 2,
            10,
        );
        // 3.1 Flash-Lite had no introductory price
        expect(assistantMessageCost(intro)).toBe(assistantMessageCost(inputs()));
    });

    it("averages the assistant's growing conversation", () => {
        // Message k sends the instructions, the new message and k - 1 earlier exchanges
        const exchange = 20 + 178;
        const average = (5 * (363 + 20) + (0 + 1 + 2 + 3 + 4) * exchange) / 5;
        expect(assistantInputTokens(inputs())).toBeCloseTo(average, 10);
        expect(assistantMessageCost(inputs())).toBeCloseTo((average * 0.25 + 178 * 1.5) / 1e6, 12);
    });

    it("stops counting history at the 40 messages the server keeps", () => {
        const long = assistantInputTokens(inputs({ messagesPerChat: 200 }));
        expect(long).toBeLessThan(363 + 20 + 19.5 * (20 + 178) + 1);
        expect(assistantInputTokens(inputs({ assistantReplyTokens: 5_000 }))).toBe(
            assistantInputTokens(inputs({ assistantReplyTokens: 800 })),
        );
    });

    it("prices a word look-up", () => {
        expect(lookupCost(inputs())).toBeCloseTo((330 * 1.5 + 18 * 7.5) / 1e6, 12);
    });
});

describe("a month of LINK", () => {
    it("answers the 50,000 learners × 10 messages a day question", () => {
        const preset = PRESETS.find((p) => p.id === "50k-chat")!;
        const e = estimate(inputs(preset.values));
        expect(e.usage.assistantMessages).toBe(15_000_000);
        expect(line(e, "assistant").monthly).toBeCloseTo(15_000_000 * assistantMessageCost(inputs()), 6);
        expect(line(e, "tutor-text").monthly).toBe(0);
    });

    it("adds every line, the safety margin last, into the totals", () => {
        const e = estimate(inputs());
        const beforeMargin = e.lines.filter((l) => l.id !== "margin").reduce((s, l) => s + l.monthly, 0);
        expect(line(e, "margin").monthly).toBeCloseTo(beforeMargin * 0.1, 8);
        expect(e.monthly).toBeCloseTo(beforeMargin * 1.1, 8);
        expect(e.yearly).toBeCloseTo(e.monthly * 12, 8);
    });

    it("spreads yearly costs and keeps one-off costs out of the monthly figure", () => {
        const base = estimate(inputs({ contingency: 0 }));
        const e = estimate(
            inputs({
                contingency: 0,
                others: [
                    { id: "a", name: "Printing", amount: 30, every: "month" },
                    { id: "b", name: "Insurance", amount: 120, every: "year" },
                    { id: "c", name: "Laptop", amount: 900, every: "once" },
                ],
            }),
        );
        expect(e.monthly - base.monthly).toBeCloseTo(30 + 10, 8);
        expect(e.oneOff).toBe(900);
        expect(e.yearly - base.yearly).toBeCloseTo(360 + 120 + 900, 8);
        expect(e.grant.runwayMonths).toBeCloseTo((10_000 - 900) / e.monthly, 8);
    });

    it("keeps a small scenario on the free plans", () => {
        const e = estimate(inputs(PRESETS.find((p) => p.id === "today")!.values));
        expect(e.web.plan).toBe("hobby");
        expect(e.api.plan).toBe("hobby");
        expect(e.clerkPlan).toBe("hobby");
        expect(e.database.tier).toBe("m0");
    });

    it("moves the website to Pro when the tutor's audio outgrows Hobby", () => {
        const e = estimate(inputs());
        expect(e.web.overHobby).toContain("origin transfer");
        expect(e.web.plan).toBe("pro");
        expect(line(e, "hosting-web").monthly).toBeGreaterThanOrEqual(20);
    });

    it("warns instead of upgrading when Hobby is forced", () => {
        const e = estimate(inputs({ webPlan: "hobby" }));
        expect(line(e, "hosting-web").monthly).toBe(0);
        expect(e.notices.some((n) => n.id === "hobby-website" && n.level === "risk")).toBe(true);
    });

    it("bills Clerk's retained users past 50,000 in bands", () => {
        expect(clerkOverage(50_000)).toBe(0);
        expect(clerkOverage(60_000)).toBeCloseTo(200, 8);
        expect(clerkOverage(150_000)).toBeCloseTo(50_000 * 0.02 + 50_000 * 0.018, 6);
        const e = estimate(inputs({ webLearners: 100_000, appLearners: 0 }));
        expect(e.clerkPlan).toBe("pro");
        expect(line(e, "clerk").monthly).toBeCloseTo(25 + clerkOverage(85_000), 6);
    });

    it("picks a bigger database as storage and load grow", () => {
        expect(estimate(inputs({ webLearners: 20_000, appLearners: 0 })).database.tier).toBe("flex");
        expect(estimate(inputs({ webLearners: 300_000, appLearners: 0 })).database.tier).toBe("m10");
    });

    it("flags Gemini's Tier 1 spending cap", () => {
        const e = estimate(inputs({ webLearners: 7_000, appLearners: 3_000 }));
        expect(e.usage.geminiMonthly).toBeGreaterThan(250);
        expect(e.notices.find((n) => n.id === "gemini-tier")?.title).toMatch(/Tier 3/);
    });

    it("flags the project's own spend cap and prepaid credit", () => {
        const off = estimate(inputs());
        expect(off.notices.some((n) => n.id === "gemini-cap" || n.id === "gemini-credit")).toBe(false);
        const e = estimate(inputs({ geminiSpendCap: 7.74, geminiCredit: 20.52 }));
        expect(e.notices.find((n) => n.id === "gemini-cap")).toBeDefined();
        expect(e.notices.find((n) => n.id === "gemini-credit")?.title).toMatch(/days?$/);
        const roomy = estimate(inputs({ geminiSpendCap: 0, geminiCredit: 10_000 }));
        expect(roomy.notices.some((n) => n.id === "gemini-cap" || n.id === "gemini-credit")).toBe(false);
    });

    it("flags the voice limits at Tier 1", () => {
        const e = estimate(inputs());
        expect(e.notices.find((n) => n.id === "voice-quota")?.level).toBe("risk");
        expect(e.notices.find((n) => n.id === "voice-rpm")?.title).toMatch(/6 learners/);
        const quiet = estimate(inputs({ webLearners: 3, appLearners: 3, workshopSize: 5 }));
        expect(quiet.notices.some((n) => n.id === "voice-quota" || n.id === "voice-rpm")).toBe(false);
    });
});

describe("the grant", () => {
    it("finds the most learners the grant pays for", () => {
        const base = inputs();
        const most = learnersTheGrantCovers(base);
        const cost = (n: number) => {
            const app = Math.round(n * 0.3);
            return estimate({ ...base, webLearners: n - app, appLearners: app }).grant.planCost;
        };
        expect(most).toBeGreaterThan(0);
        expect(cost(most)).toBeLessThanOrEqual(10_000);
        expect(cost(most + 1)).toBeGreaterThan(10_000);
    });

    it("covers no one when the fixed costs alone are more than is left", () => {
        expect(learnersTheGrantCovers(inputs({ spent: 9_995 }))).toBe(0);
    });
});

describe("shared links", () => {
    it("round-trips a changed scenario and writes only what changed", () => {
        const changed = inputs({
            webLearners: 5_000,
            period: "intro",
            appleDeveloper: false,
            others: [{ id: "x", name: "Food, drinks", amount: 45.5, every: "once" }],
        });
        const query = encodeInputs(changed);
        expect(query).not.toContain("activeDays");
        const back = decodeInputs(query);
        expect(back).toEqual({ ...changed, others: [{ ...changed.others[0], id: "0" }] });
        expect(encodeInputs(DEFAULT_INPUTS)).toBe("");
    });

    it("ignores values nobody could have typed", () => {
        const back = decodeInputs(
            "webLearners=-5&activeDays=abc&period=2030&webPlan=enterprise&appleDeveloper=yes&others=%5B%5B1%2C2%2C3%5D%5D&grant=1e20",
        );
        expect(back.webLearners).toBe(0);
        expect(back.activeDays).toBe(DEFAULT_INPUTS.activeDays);
        expect(back.period).toBe("2027");
        expect(back.webPlan).toBe("auto");
        expect(back.appleDeveloper).toBe(true);
        expect(back.others).toEqual([]);
        expect(back.grant).toBe(1_000_000_000);
        expect(decodeInputs("others=not-json").others).toEqual([]);
    });
});

describe("the spreadsheet download", () => {
    it("quotes commas and stops typed names from becoming formulas", () => {
        const withOthers = inputs({
            others: [{ id: "a", name: '=HYPERLINK("x"), "trip"', amount: 10, every: "month" }],
        });
        const csv = toCsv(withOthers, estimate(withOthers), 100);
        expect(csv).toContain(`"'=HYPERLINK(""x""), ""trip"""`);
        expect(csv.split("\r\n")[2]).toBe(
            "Group,Cost,How it's worked out,Per month (USD),Per year (USD),Billed",
        );
    });

    it("converts amounts when showing Singapore dollars", () => {
        const sgd = inputs({ currency: "SGD" });
        const csv = toCsv(sgd, estimate(sgd), 1);
        const total = csv.split("\r\n").find((row) => row.startsWith("Total,"))!;
        expect(Number(total.split(",")[3])).toBeCloseTo(
            Math.round(estimate(sgd).monthly * sgd.fx * 100) / 100,
            2,
        );
    });
});

describe("money", () => {
    it("shows enough decimals for tiny amounts", () => {
        expect(formatMoney(0.000462, "USD", 1, true)).toBe("$0.000462");
        expect(formatMoney(0.0547, "USD", 1, true)).toBe("$0.0547");
        expect(formatMoney(1234.5, "USD", 1)).toBe("$1,235");
        expect(formatMoney(10, "SGD", 1.2917)).toBe("S$12.92");
    });
});

describe("peak online", () => {
    it("never counts more learners online than there are", () => {
        const r = estimate({ ...DEFAULT_INPUTS, webLearners: 3, appLearners: 3, workshopSize: 30 });
        expect(r.usage.peakOnline).toBe(6);
        expect(r.notices.map((n) => n.id)).not.toContain("voice-rpm");
        expect(r.notices.map((n) => n.id)).not.toContain("signin");
    });
});
