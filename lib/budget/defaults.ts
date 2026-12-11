import type { PricePeriod, TextModelId, VoiceId } from "./prices";
import { GEMINI_ACCOUNT, USD_TO_SGD } from "./prices";

export type Cadence = "month" | "year" | "once";

/** A cost the planner doesn't know about, typed in by whoever is planning. */
export type OtherCost = { id: string; name: string; amount: number; every: Cadence };

export type AssistantModel = Extract<TextModelId, "gemini-3.1-flash-lite" | "gemini-3.5-flash-lite">;

export type BudgetInputs = {
    // ---- the scenario
    /** Learners who use the website in a month. */
    webLearners: number;
    /** Learners who use the mobile app in a month. */
    appLearners: number;
    /** Days in a month a learner opens LINK. */
    activeDays: number;
    /** LINK Assistant messages a website learner sends on a day they use LINK. The app has no assistant. */
    assistantMessages: number;
    /** Speaking practice sessions (one lesson's role-play) a learner does on a day they use LINK. */
    speakingSessions: number;
    /** Words an app learner holds for a translation on a day they use LINK. */
    lookups: number;
    period: PricePeriod;
    currency: "USD" | "SGD";

    // ---- the grant
    grant: number;
    spent: number;
    months: number;
    others: OtherCost[];

    // ---- LINK Assistant (website)
    assistantModel: AssistantModel;
    messagesPerChat: number;
    assistantSystemTokens: number;
    learnerMessageTokens: number;
    assistantReplyTokens: number;

    // ---- speaking tutor (website and app)
    tutorTurns: number;
    draftInputTokens: number;
    draftOutputTokens: number;
    thinkingTokens: number;
    recordingSeconds: number;
    transcribeTextTokens: number;
    transcribeOutputTokens: number;
    /** % of tutor replies the code sends back to be rewritten (an English word the lesson didn't teach). */
    rewriteShare: number;
    webVoice: Exclude<VoiceId, "cloud-3.1-flash-tts">;
    appVoice: VoiceId;
    speechSeconds: number;
    voiceTextTokens: number;
    /** % extra voice for retries and a second voice started when the first stalls. */
    voiceOverhead: number;
    /** Voice requests per reply: a reply is read in up to three pieces at once. */
    voiceChunks: number;

    // ---- word look-ups (app)
    lookupInputTokens: number;
    lookupOutputTokens: number;
    /** % of look-ups answered from the shared cache, so never sent to Gemini. */
    lookupCacheShare: number;

    // ---- traffic
    pageViews: number;
    cdnRequests: number;
    transferMb: number;
    appCalls: number;
    turnSeconds: number;
    functionMemoryGb: number;
    imageTransformations: number;

    // ---- accounts and data
    /** % of a month's learners who come back a day or more after signing up (Clerk bills these). */
    retainedShare: number;
    /** Learners online at once in the biggest workshop. */
    workshopSize: number;
    /** % of a day's learners online together at the busiest moment of an ordinary day. */
    peakShare: number;
    opsPerOnlineLearner: number;
    accountsPerLearner: number;
    kbPerAccount: number;
    contactEmails: number;

    // ---- plans
    webPlan: "auto" | "hobby" | "pro";
    apiPlan: "auto" | "hobby" | "pro";
    clerkPlan: "auto" | "hobby" | "pro" | "pro-annual";
    databasePlan: "auto" | "m0" | "flex" | "m10";
    emailPlan: "free" | "personal";
    expoPlan: "free" | "starter";
    appleDeveloper: boolean;
    domain: boolean;

    // ---- margin and money
    contingency: number;
    fx: number;
    /** The Gemini project's monthly spend cap, in US$. */
    geminiSpendCap: number;
    /** Prepaid Gemini credit left, in US$. */
    geminiCredit: number;
};

/**
 * Defaults. The token and speech figures were measured on 10 December 2026 by
 * running the live code against Gemini: a full MRT-lesson role-play in Bengali
 * and in Tamil, a five-message LINK Assistant chat, and two word look-ups.
 * Figures marked as estimates in the planner are not measured.
 */
export const DEFAULT_INPUTS: BudgetInputs = {
    webLearners: 700,
    appLearners: 300,
    activeDays: 8,
    assistantMessages: 3,
    speakingSessions: 1,
    lookups: 5,
    period: "2027",
    currency: "USD",

    grant: 10_000,
    spent: 0,
    months: 12,
    others: [],

    assistantModel: "gemini-3.1-flash-lite",
    messagesPerChat: 5,
    assistantSystemTokens: 363,
    learnerMessageTokens: 20,
    assistantReplyTokens: 178,

    tutorTurns: 8,
    draftInputTokens: 1_150,
    draftOutputTokens: 70,
    thinkingTokens: 0,
    recordingSeconds: 6,
    transcribeTextTokens: 196,
    transcribeOutputTokens: 20,
    rewriteShare: 5,
    webVoice: "gemini-3.8-flash-lite-tts",
    appVoice: "gemini-3.8-flash-lite-tts",
    speechSeconds: 12,
    voiceTextTokens: 45,
    voiceOverhead: 5,
    voiceChunks: 2,

    lookupInputTokens: 330,
    lookupOutputTokens: 18,
    lookupCacheShare: 80,

    pageViews: 15,
    cdnRequests: 100,
    transferMb: 3,
    appCalls: 10,
    turnSeconds: 9,
    functionMemoryGb: 2,
    imageTransformations: 1_500,

    retainedShare: 85,
    workshopSize: 30,
    peakShare: 10,
    opsPerOnlineLearner: 0.5,
    accountsPerLearner: 2,
    kbPerAccount: 15,
    contactEmails: 20,

    webPlan: "auto",
    apiPlan: "auto",
    clerkPlan: "auto",
    databasePlan: "auto",
    emailPlan: "free",
    expoPlan: "free",
    appleDeveloper: true,
    domain: true,

    contingency: 10,
    fx: USD_TO_SGD,
    geminiSpendCap: Math.round((GEMINI_ACCOUNT.spendCapSgd / USD_TO_SGD) * 100) / 100,
    geminiCredit: Math.round((GEMINI_ACCOUNT.creditSgd / USD_TO_SGD) * 100) / 100,
};

type ScenarioFields = Pick<
    BudgetInputs,
    "webLearners" | "appLearners" | "activeDays" | "assistantMessages" | "speakingSessions" | "lookups"
>;

export type Preset = { id: string; label: string; hint: string; values: ScenarioFields };

export const PRESETS: Preset[] = [
    {
        id: "today",
        label: "Today",
        hint: "About 6 learners were active in the 30 days to 10 Dec 2026",
        values: {
            webLearners: 3,
            appLearners: 3,
            activeDays: 4,
            assistantMessages: 3,
            speakingSessions: 1,
            lookups: 5,
        },
    },
    {
        id: "workshops",
        label: "Workshops",
        hint: "100 learners, mostly at weekly workshops",
        values: {
            webLearners: 70,
            appLearners: 30,
            activeDays: 4,
            assistantMessages: 3,
            speakingSessions: 2,
            lookups: 8,
        },
    },
    {
        id: "1k",
        label: "1k learners",
        hint: "The planner's starting point",
        values: {
            webLearners: 700,
            appLearners: 300,
            activeDays: 8,
            assistantMessages: 3,
            speakingSessions: 1,
            lookups: 5,
        },
    },
    {
        id: "10k",
        label: "10k learners",
        hint: "Every learner practising twice a week",
        values: {
            webLearners: 6_000,
            appLearners: 4_000,
            activeDays: 8,
            assistantMessages: 3,
            speakingSessions: 1,
            lookups: 5,
        },
    },
    {
        id: "50k-chat",
        label: "50k × 10 messages",
        hint: "50,000 website learners each sending 10 assistant messages every day",
        values: {
            webLearners: 50_000,
            appLearners: 0,
            activeDays: 30,
            assistantMessages: 10,
            speakingSessions: 0,
            lookups: 0,
        },
    },
];
