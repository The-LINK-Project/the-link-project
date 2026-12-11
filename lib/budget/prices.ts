/**
 * Every price the Cost Planner (/budget) uses, in US dollars, with where it
 * came from. Read off each provider's own pricing page on 10 December 2026.
 * When a provider changes a price, change it here: the planner, its CSV and
 * its tests all read from this file.
 *
 * Token prices are per million tokens, Standard (not Batch, not cached).
 */

export const PRICES_CHECKED = "10 December 2026";

/** Google's introductory prices for its 3.8 models end on 31 December 2026. */
export type PricePeriod = "2027" | "intro";

/** A price that changes on 1 January 2027, or one that doesn't. */
export type Rate = number | { intro: number; from2027: number };

export function rate(value: Rate, period: PricePeriod): number {
    if (typeof value === "number") return value;
    return period === "intro" ? value.intro : value.from2027;
}

export const SOURCES = {
    gemini: "https://ai.google.dev/gemini-api/docs/pricing",
    geminiDeprecations: "https://ai.google.dev/gemini-api/docs/deprecations",
    geminiTiers: "https://ai.google.dev/gemini-api/docs/rate-limits",
    cloudTts: "https://cloud.google.com/text-to-speech/pricing",
    openai: "https://developers.openai.com/api/docs/pricing",
    openaiDeprecations: "https://developers.openai.com/api/docs/deprecations",
    vercel: "https://vercel.com/pricing",
    vercelHobby: "https://vercel.com/docs/plans/hobby",
    vercelSin1: "https://vercel.com/docs/pricing/regional-pricing/sin1",
    vercelIad1: "https://vercel.com/docs/pricing/regional-pricing/iad1",
    vercelCdn: "https://vercel.com/docs/pricing/flat-rate-cdn",
    clerk: "https://clerk.com/pricing",
    atlas: "https://www.mongodb.com/pricing",
    atlasFree: "https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/",
    emailjs: "https://www.emailjs.com/pricing",
    expo: "https://expo.dev/pricing",
    apple: "https://developer.apple.com/programs/enroll/",
    namecheap: "https://www.namecheap.com/domains/registration/gtld/org/",
    fx: "https://wise.com/us/currency-converter/usd-to-sgd-rate",
} as const;

// ------------------------------------------------------------ Gemini (text)

export type TextModelId = "gemini-3.8-flash" | "gemini-3.1-flash-lite" | "gemini-3.5-flash-lite";

export const TEXT_MODELS: Record<TextModelId, { name: string; input: Rate; audioInput: Rate; output: Rate }> =
    {
        // One input price for text and audio. Output includes thinking tokens.
        "gemini-3.8-flash": {
            name: "Gemini 3.8 Flash",
            input: { intro: 0.75, from2027: 1.5 },
            audioInput: { intro: 0.75, from2027: 1.5 },
            output: { intro: 3.75, from2027: 7.5 },
        },
        "gemini-3.1-flash-lite": {
            name: "Gemini 3.1 Flash-Lite",
            input: 0.25,
            audioInput: 0.5,
            output: 1.5,
        },
        // Named by Google as 3.1 Flash-Lite's replacement (earliest shutdown 7 May 2027).
        "gemini-3.5-flash-lite": {
            name: "Gemini 3.5 Flash-Lite",
            input: 0.3,
            audioInput: 0.3,
            output: 2.5,
        },
    };

// ------------------------------------------------------------ voices

export type VoiceId = "gemini-3.8-flash-lite-tts" | "gemini-3.8-flash-tts" | "cloud-3.1-flash-tts";

/** Speech is billed as audio tokens: 25 for every second of speech. */
export const AUDIO_OUTPUT_TOKENS_PER_SECOND = 25;
/** A recording sent to Gemini costs 32 tokens a second. */
export const AUDIO_INPUT_TOKENS_PER_SECOND = 32;

export const VOICES: Record<VoiceId, { name: string; detail: string; textInput: Rate; audioOutput: Rate }> = {
    "gemini-3.8-flash-lite-tts": {
        name: "Gemini 3.8 Flash-Lite TTS",
        detail: "Gemini API. First voice on the website and in the app today.",
        textInput: { intro: 0.5, from2027: 1 },
        audioOutput: { intro: 6, from2027: 12 },
    },
    "gemini-3.8-flash-tts": {
        name: "Gemini 3.8 Flash TTS",
        detail: "Gemini API. Second voice, used when Flash-Lite TTS is out of its daily quota.",
        textInput: { intro: 0.5, from2027: 1 },
        audioOutput: { intro: 9, from2027: 18 },
    },
    "cloud-3.1-flash-tts": {
        name: "Cloud Text-to-Speech, 3.1 Flash TTS",
        detail: "What the app would use if GOOGLE_TTS_CREDENTIALS were set. Preview; earliest shutdown 18 Dec 2026.",
        textInput: 1,
        audioOutput: 20,
    },
};

// ------------------------------------------------------------ Gemini tiers

/** Monthly spend cap on the billing account. Reaching it pauses every key until the 1st. */
export const GEMINI_TIERS = [
    { name: "Tier 1", cap: 250, howToReach: "$5 in Prepay, or a linked Postpay account" },
    {
        name: "Tier 2",
        cap: 2_000,
        howToReach: "$100 added to Prepay (at once), or $100 paid on Postpay plus 3 days",
    },
    {
        name: "Tier 3",
        cap: 20_000,
        howToReach: "$1,000 added to Prepay (at once), or $1,000 paid on Postpay plus 30 days",
    },
] as const;

/**
 * The Gemini project's own settings, read from AI Studio on 11 Dec 2026
 * (project "Ruhan Link Project Mobile", gen-lang-client-0959003458, Tier 1, Prepay).
 * The website and the app share its one key.
 */
export const GEMINI_ACCOUNT = {
    checked: "11 Dec 2026",
    spendCapSgd: 10,
    creditSgd: 26.51,
    autoReload: false,
} as const;

/** Tier 1 limits for each voice model (3.8 Flash-Lite TTS and 3.8 Flash TTS), from AI Studio on 11 Dec 2026. */
export const VOICE_LIMITS = { requestsPerDay: 100, requestsPerMinute: 10, models: 2 } as const;

// ------------------------------------------------------------ Vercel

export type VercelRegion = "sin1" | "iad1";

/** Pro on-demand rates. The website runs in sin1 (Singapore), the app's API in iad1. */
export const VERCEL_RATES: Record<
    VercelRegion,
    { invocationsPerMillion: number; cpuHour: number; memoryGbHour: number; originTransferGb: number }
> = {
    sin1: { invocationsPerMillion: 0.6, cpuHour: 0.16, memoryGbHour: 0.0133, originTransferGb: 0.27 },
    iad1: { invocationsPerMillion: 0.6, cpuHour: 0.128, memoryGbHour: 0.0106, originTransferGb: 0.06 },
};

export const VERCEL_PRO = {
    seat: 20,
    /** Included every month, spent on usage first. */
    usageCredit: 20,
    imageTransformationsPer1k: 0.0605,
    analyticsPer100k: 3,
    /** Flat Rate CDN tiers: CDN requests and data sent to visitors. The first comes with Pro. */
    cdnTiers: [
        { price: 0, requests: 1_000_000, transferGb: 1_000 },
        { price: 20, requests: 10_000_000, transferGb: 50_000 },
        { price: 100, requests: 50_000_000, transferGb: 50_000 },
        { price: 300, requests: 150_000_000, transferGb: 50_000 },
    ],
    /** Above the top tier everything is on demand (sin1 rates). */
    cdnRequestsPerMillion: 2.6,
    dataTransferGb: 0.16,
} as const;

/** What a Hobby team gets each month. It can't buy more: going over pauses the team. */
export const VERCEL_HOBBY = {
    cdnRequests: 1_000_000,
    dataTransferGb: 100,
    originTransferGb: 10,
    invocations: 1_000_000,
    cpuHours: 4,
    memoryGbHours: 360,
    imageTransformations: 5_000,
    analyticsEvents: 50_000,
} as const;

// ------------------------------------------------------------ Clerk

export const CLERK = {
    /** Monthly retained users included on every plan. */
    includedUsers: 50_000,
    pro: 25,
    proAnnual: 20,
    /** Per retained user above 50,000, in bands. */
    overage: [
        { upTo: 100_000, each: 0.02 },
        { upTo: 1_000_000, each: 0.018 },
        { upTo: 10_000_000, each: 0.015 },
        { upTo: Infinity, each: 0.012 },
    ],
} as const;

// ------------------------------------------------------------ MongoDB Atlas

export const ATLAS = {
    m0: { storageGb: 0.5, opsPerSecond: 100 },
    /** Flex: 5 GB, priced by the busiest 100 ops/s band reached. */
    flex: {
        storageGb: 5,
        bands: [
            { opsPerSecond: 100, monthly: 8 },
            { opsPerSecond: 200, monthly: 15 },
            { opsPerSecond: 300, monthly: 21 },
            { opsPerSecond: 400, monthly: 26 },
            { opsPerSecond: 500, monthly: 30 },
        ],
    },
    /** M10 on AWS Singapore (ap-southeast-1), 10 GB, at $0.09 an hour for 720 hours. */
    m10: { monthly: 64.8, backupPerGbMonth: 0.14, includedStorageGb: 10 },
} as const;

// ------------------------------------------------------------ the rest

export const EMAILJS = {
    free: { monthly: 0, emails: 200 },
    personal: { monthly: 9, emails: 2_000 },
} as const;
export const EXPO = { free: 0, starter: 19 } as const;
export const APPLE_DEVELOPER_YEARLY = 99;
export const GOOGLE_PLAY_ONE_TIME = 25;
/** thelinkproject.org is with Namecheap and renews on 15 May 2027: $18.98 plus the $0.20 ICANN fee. */
export const DOMAIN_YEARLY = 19.18;

/** Mid-market, Wise, 10 December 2026. */
export const USD_TO_SGD = 1.2917;
