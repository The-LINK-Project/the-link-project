/**
 * The Cost Planner's arithmetic: what LINK costs to run for a given scenario,
 * line by line, and how far the grant goes. Pure functions, all in US dollars;
 * `money` only formats the text that describes each line.
 */

import type { BudgetInputs, Cadence } from "./defaults";
import {
    APPLE_DEVELOPER_YEARLY,
    ATLAS,
    AUDIO_INPUT_TOKENS_PER_SECOND,
    AUDIO_OUTPUT_TOKENS_PER_SECOND,
    CLERK,
    DOMAIN_YEARLY,
    EMAILJS,
    EXPO,
    GEMINI_TIERS,
    VOICE_LIMITS,
    TEXT_MODELS,
    VERCEL_HOBBY,
    VERCEL_PRO,
    VERCEL_RATES,
    VOICES,
    rate,
    type PricePeriod,
    type VercelRegion,
    type VoiceId,
} from "./prices";

export type Group =
    | "AI"
    | "Hosting"
    | "Accounts and data"
    | "Apps and domain"
    | "Your other costs"
    | "Safety margin";

export type LineItem = {
    id: string;
    group: Group;
    name: string;
    detail: string;
    /** Per month. A yearly cost is spread over the year; a one-off cost is 0 here. */
    monthly: number;
    /** Over a year: twelve months, a yearly cost once, or the one-off amount. */
    yearly: number;
    cadence: Cadence;
};

export type Notice = { id: string; level: "risk" | "watch" | "info"; title: string; body: string };

export type HostingUsage = {
    invocations: number;
    cpuHours: number;
    memoryGbHours: number;
    originGb: number;
    transferGb: number;
    cdnRequests: number;
    analyticsEvents: number;
    imageTransformations: number;
};

export type HostingCost = {
    plan: "hobby" | "pro";
    monthly: number;
    usage: HostingUsage;
    /** Pro usage before the $20 credit. */
    usageCost: number;
    /** Hobby allowances this scenario goes past. */
    overHobby: string[];
};

export type Estimate = {
    lines: LineItem[];
    /** Every cost that recurs, per month, safety margin included. */
    monthly: number;
    /** Twelve months of that, plus one-off costs. */
    yearly: number;
    oneOff: number;
    learners: number;
    perLearner: number;
    units: {
        assistantMessage: number;
        speakingSession: number;
        speakingSessionText: number;
        speakingSessionVoice: number;
        lookup: number;
    };
    usage: {
        assistantMessages: number;
        speakingSessions: number;
        tutorTurns: number;
        lookups: number;
        lookupsSent: number;
        voiceRequestsPerDay: number;
        geminiMonthly: number;
        retainedUsers: number;
        storageGb: number;
        peakOnline: number;
        peakOps: number;
    };
    web: HostingCost;
    api: HostingCost;
    clerkPlan: "hobby" | "pro" | "pro-annual";
    database: { tier: "m0" | "flex" | "m10"; monthly: number };
    grant: {
        remaining: number;
        planCost: number;
        left: number;
        /** Months the remaining grant pays for at this rate (Infinity when nothing costs anything). */
        runwayMonths: number;
    };
    notices: Notice[];
};

const MILLION = 1_000_000;

// ------------------------------------------------------------ formatting

/** Money in the planner's currency, with as many decimals as a small amount needs. */
export function formatMoney(usd: number, currency: "USD" | "SGD", fx: number, precise = false): string {
    const value = currency === "SGD" ? usd * fx : usd;
    const symbol = currency === "SGD" ? "S$" : "$";
    const sign = value < 0 ? "−" : "";
    const abs = Math.abs(value);
    // Totals to the cent (whole dollars past $1,000); unit costs to three
    // significant figures, so a fraction of a cent still reads as something.
    let min = 2;
    let max = 2;
    if (!precise && abs >= 1_000) min = max = 0;
    else if (precise && abs > 0 && abs < 1) max = Math.min(6, Math.max(2, 2 - Math.floor(Math.log10(abs))));
    return `${sign}${symbol}${abs.toLocaleString("en-US", {
        minimumFractionDigits: min,
        maximumFractionDigits: max,
    })}`;
}

export function formatCount(value: number): string {
    if (value >= 10) return Math.round(value).toLocaleString("en-US");
    return value.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

// ------------------------------------------------------------ AI unit costs

/**
 * The tokens a LINK Assistant message sends, averaged over a conversation.
 * Every message carries the instructions and the whole conversation so far,
 * up to the last 40 messages (chatbot.actions.ts), so later messages cost more.
 */
export function assistantInputTokens(inputs: BudgetInputs): number {
    const n = Math.max(1, Math.round(inputs.messagesPerChat));
    const exchange = inputs.learnerMessageTokens + assistantReply(inputs);
    let total = 0;
    for (let k = 1; k <= n; k++) {
        // 40 messages kept: this one plus 39 before it, which is 19.5 exchanges.
        const earlier = Math.min(k - 1, 19.5);
        total += inputs.assistantSystemTokens + inputs.learnerMessageTokens + earlier * exchange;
    }
    return total / n;
}

/** Replies are capped at 800 tokens (chatbot.actions.ts). */
function assistantReply(inputs: BudgetInputs): number {
    return Math.min(inputs.assistantReplyTokens, 800);
}

export function assistantMessageCost(inputs: BudgetInputs, model = inputs.assistantModel): number {
    const m = TEXT_MODELS[model];
    const p = inputs.period;
    return (
        (assistantInputTokens(inputs) * rate(m.input, p) + assistantReply(inputs) * rate(m.output, p)) /
        MILLION
    );
}

/** The tutor's thinking and listening for one session: replies, transcriptions and rewrites. */
export function speakingTextCost(inputs: BudgetInputs): number {
    const m = TEXT_MODELS["gemini-3.8-flash"];
    const p = inputs.period;
    const input = rate(m.input, p);
    const audio = rate(m.audioInput, p);
    const output = rate(m.output, p);
    const turns = Math.max(1, inputs.tutorTurns);
    // The tutor speaks first, so every turn after the opening has a recording.
    const recordings = turns - 1;
    const replyOut = inputs.draftOutputTokens + inputs.thinkingTokens;

    const drafts = turns * (inputs.draftInputTokens * input + replyOut * output);
    const transcriptions =
        recordings *
        (inputs.transcribeTextTokens * input +
            inputs.recordingSeconds * AUDIO_INPUT_TOKENS_PER_SECOND * audio +
            (inputs.transcribeOutputTokens + inputs.thinkingTokens) * output);
    // A rewrite resends the instructions with the reply to fix, about 150 tokens more.
    const rewrites =
        turns * (inputs.rewriteShare / 100) * ((inputs.draftInputTokens + 150) * input + replyOut * output);
    return (drafts + transcriptions + rewrites) / MILLION;
}

/** The tutor's voice for one session. */
export function speakingVoiceCost(inputs: BudgetInputs, voice: VoiceId): number {
    const v = VOICES[voice];
    const p = inputs.period;
    const perReply =
        inputs.voiceTextTokens * rate(v.textInput, p) +
        inputs.speechSeconds * AUDIO_OUTPUT_TOKENS_PER_SECOND * rate(v.audioOutput, p);
    return (Math.max(1, inputs.tutorTurns) * perReply * (1 + inputs.voiceOverhead / 100)) / MILLION;
}

export function lookupCost(inputs: BudgetInputs): number {
    const m = TEXT_MODELS["gemini-3.8-flash"];
    const p = inputs.period;
    return (
        (inputs.lookupInputTokens * rate(m.input, p) +
            (inputs.lookupOutputTokens + inputs.thinkingTokens) * rate(m.output, p)) /
        MILLION
    );
}

// ------------------------------------------------------------ hosting

/** Bytes a tutor turn moves: the reply as base64 WAV (24 kHz, 16-bit) and the recording as base64 WAV (16 kHz) plus the history. */
function turnBytes(inputs: BudgetInputs) {
    const response = inputs.speechSeconds * 48_000 * (4 / 3);
    const request = inputs.recordingSeconds * 32_000 * (4 / 3) + 4_000;
    return { response, request };
}

export function webUsage(inputs: BudgetInputs): HostingUsage {
    const days = inputs.webLearners * inputs.activeDays;
    const views = days * inputs.pageViews;
    const messages = days * inputs.assistantMessages;
    const turns = days * inputs.speakingSessions * Math.max(1, inputs.tutorTurns);
    const bytes = turnBytes(inputs);
    const hasVisitors = inputs.webLearners > 0;
    return {
        invocations: views + messages + turns,
        // Estimates: a page render about 50 ms of CPU, a tutor turn about 150 ms
        // (most of a turn is waiting on Gemini, which isn't billed as CPU).
        cpuHours: (views * 0.05 + messages * 0.03 + turns * 0.15) / 3_600,
        // Memory is billed while a function runs, waiting included. One request
        // per instance is assumed, so this is an upper bound: Fluid compute
        // shares an instance between requests that overlap.
        memoryGbHours:
            ((views * 0.4 + messages * 2 + turns * inputs.turnSeconds) * inputs.functionMemoryGb) / 3_600,
        originGb: (views * 40_000 + messages * 6_000 + turns * (bytes.response + bytes.request)) / 1e9,
        transferGb: (days * inputs.transferMb * 1e6 + turns * bytes.response) / 1e9,
        cdnRequests: days * inputs.cdnRequests + messages + turns,
        analyticsEvents: views,
        imageTransformations: hasVisitors ? inputs.imageTransformations : 0,
    };
}

export function apiUsage(inputs: BudgetInputs): HostingUsage {
    const days = inputs.appLearners * inputs.activeDays;
    const turns = days * inputs.speakingSessions * Math.max(1, inputs.tutorTurns);
    const lookups = days * inputs.lookups;
    const calls = days * inputs.appCalls;
    const bytes = turnBytes(inputs);
    const invocations = turns + lookups + calls;
    return {
        invocations,
        cpuHours: (turns * 0.15 + lookups * 0.02 + calls * 0.02) / 3_600,
        memoryGbHours:
            ((turns * inputs.turnSeconds + lookups * 2 + calls * 0.3) * inputs.functionMemoryGb) / 3_600,
        originGb: (turns * (bytes.response + bytes.request) + lookups * 1_500 + calls * 8_000) / 1e9,
        transferGb: (turns * bytes.response + lookups * 500 + calls * 4_000) / 1e9,
        cdnRequests: invocations,
        analyticsEvents: 0,
        imageTransformations: 0,
    };
}

function cdnCost(requests: number, transferGb: number): number {
    for (const tier of VERCEL_PRO.cdnTiers) {
        if (requests <= tier.requests && transferGb <= tier.transferGb) return tier.price;
    }
    return (requests / MILLION) * VERCEL_PRO.cdnRequestsPerMillion + transferGb * VERCEL_PRO.dataTransferGb;
}

/** What a month of this usage costs on Vercel Pro, before the included $20 credit. */
export function proUsageCost(usage: HostingUsage, region: VercelRegion): number {
    const r = VERCEL_RATES[region];
    return (
        (usage.invocations / MILLION) * r.invocationsPerMillion +
        usage.cpuHours * r.cpuHour +
        usage.memoryGbHours * r.memoryGbHour +
        usage.originGb * r.originTransferGb +
        (usage.imageTransformations / 1_000) * VERCEL_PRO.imageTransformationsPer1k +
        (usage.analyticsEvents / 100_000) * VERCEL_PRO.analyticsPer100k +
        cdnCost(usage.cdnRequests, usage.transferGb)
    );
}

export function hobbyOverages(usage: HostingUsage): string[] {
    const h = VERCEL_HOBBY;
    const over: string[] = [];
    if (usage.cdnRequests > h.cdnRequests) over.push("CDN requests");
    if (usage.transferGb > h.dataTransferGb) over.push("data transfer");
    if (usage.originGb > h.originTransferGb) over.push("origin transfer");
    if (usage.invocations > h.invocations) over.push("function invocations");
    if (usage.cpuHours > h.cpuHours) over.push("CPU time");
    if (usage.memoryGbHours > h.memoryGbHours) over.push("function memory");
    if (usage.imageTransformations > h.imageTransformations) over.push("image transformations");
    if (usage.analyticsEvents > h.analyticsEvents) over.push("analytics events");
    return over;
}

function hosting(usage: HostingUsage, region: VercelRegion, choice: "auto" | "hobby" | "pro"): HostingCost {
    const overHobby = hobbyOverages(usage);
    const plan = choice === "auto" ? (overHobby.length > 0 ? "pro" : "hobby") : choice;
    const usageCost = proUsageCost(usage, region);
    const monthly = plan === "hobby" ? 0 : VERCEL_PRO.seat + Math.max(0, usageCost - VERCEL_PRO.usageCredit);
    return { plan, monthly, usage, usageCost, overHobby };
}

// ------------------------------------------------------------ accounts and data

export function clerkOverage(retained: number): number {
    let cost = 0;
    let from: number = CLERK.includedUsers;
    for (const band of CLERK.overage) {
        if (retained <= from) break;
        cost += (Math.min(retained, band.upTo) - from) * band.each;
        from = band.upTo;
    }
    return cost;
}

function database(inputs: BudgetInputs, storageGb: number, peakOps: number) {
    const fitsM0 = storageGb <= ATLAS.m0.storageGb && peakOps <= ATLAS.m0.opsPerSecond;
    const flexBand = ATLAS.flex.bands.find((band) => peakOps <= band.opsPerSecond);
    const fitsFlex = storageGb <= ATLAS.flex.storageGb && flexBand !== undefined;
    const tier =
        inputs.databasePlan !== "auto" ? inputs.databasePlan : fitsM0 ? "m0" : fitsFlex ? "flex" : "m10";
    const flexPrice = (flexBand ?? ATLAS.flex.bands[ATLAS.flex.bands.length - 1]).monthly;
    const monthly =
        tier === "m0"
            ? 0
            : tier === "flex"
              ? flexPrice
              : ATLAS.m10.monthly + Math.max(storageGb, 0.1) * ATLAS.m10.backupPerGbMonth;
    return { tier, monthly, fitsM0, fitsFlex } as const;
}

// ------------------------------------------------------------ the estimate

export function estimate(inputs: BudgetInputs): Estimate {
    const p: PricePeriod = inputs.period;
    const money = (usd: number) => formatMoney(usd, inputs.currency, inputs.fx);
    const unit = (usd: number) => formatMoney(usd, inputs.currency, inputs.fx, true);
    const count = formatCount;

    const learners = inputs.webLearners + inputs.appLearners;
    const webDays = inputs.webLearners * inputs.activeDays;
    const appDays = inputs.appLearners * inputs.activeDays;
    const turnsPerSession = Math.max(1, inputs.tutorTurns);

    const lines: LineItem[] = [];
    const monthlyLine = (line: Omit<LineItem, "yearly" | "cadence">) =>
        lines.push({ ...line, yearly: line.monthly * 12, cadence: "month" });

    // ---- AI
    const assistantMessages = webDays * inputs.assistantMessages;
    const perMessage = assistantMessageCost(inputs);
    monthlyLine({
        id: "assistant",
        group: "AI",
        name: "LINK Assistant",
        detail: `${count(assistantMessages)} messages a month × ${unit(perMessage)}, ${TEXT_MODELS[inputs.assistantModel].name}`,
        monthly: assistantMessages * perMessage,
    });

    const webSessions = webDays * inputs.speakingSessions;
    const appSessions = appDays * inputs.speakingSessions;
    const sessions = webSessions + appSessions;
    const textPerSession = speakingTextCost(inputs);
    monthlyLine({
        id: "tutor-text",
        group: "AI",
        name: "Speaking tutor: listening and replies",
        detail: `${count(sessions)} sessions a month × ${unit(textPerSession)}, Gemini 3.8 Flash`,
        monthly: sessions * textPerSession,
    });

    const webVoice = speakingVoiceCost(inputs, inputs.webVoice);
    const appVoice = speakingVoiceCost(inputs, inputs.appVoice);
    const sameVoice = inputs.webVoice === inputs.appVoice;
    monthlyLine({
        id: "tutor-voice",
        group: "AI",
        name: "Speaking tutor: voice",
        detail: sameVoice
            ? `${count(sessions)} sessions × ${unit(webVoice)}, ${VOICES[inputs.webVoice].name}`
            : `Website ${count(webSessions)} × ${unit(webVoice)} (${VOICES[inputs.webVoice].name}); app ${count(appSessions)} × ${unit(appVoice)} (${VOICES[inputs.appVoice].name})`,
        monthly: webSessions * webVoice + appSessions * appVoice,
    });

    const lookups = appDays * inputs.lookups;
    const lookupsSent = lookups * (1 - inputs.lookupCacheShare / 100);
    const perLookup = lookupCost(inputs);
    monthlyLine({
        id: "lookups",
        group: "AI",
        name: "Word look-ups in the app",
        detail: `${count(lookupsSent)} of ${count(lookups)} sent to Gemini 3.8 Flash × ${unit(perLookup)}; the rest come from the cache`,
        monthly: lookupsSent * perLookup,
    });

    // Everything on the Gemini API bills to one Google project; Cloud TTS doesn't.
    const appOnCloud = inputs.appVoice === "cloud-3.1-flash-tts";
    const cloudVoice = appOnCloud ? appSessions * appVoice : 0;
    const aiMonthly = lines.reduce((sum, line) => sum + line.monthly, 0);
    const geminiMonthly = aiMonthly - cloudVoice;

    // ---- hosting
    const web = hosting(webUsage(inputs), "sin1", inputs.webPlan);
    const api = hosting(apiUsage(inputs), "iad1", inputs.apiPlan);
    const hostingDetail = (h: HostingCost) =>
        h.plan === "hobby"
            ? "Vercel Hobby, free" +
              (h.overHobby.length ? `, but over its ${h.overHobby.join(", ")} allowance` : "")
            : `Vercel Pro: ${money(VERCEL_PRO.seat)} seat + ${money(Math.max(0, h.usageCost - VERCEL_PRO.usageCredit))} usage beyond the ${money(VERCEL_PRO.usageCredit)} credit (usage ${money(h.usageCost)})`;
    monthlyLine({
        id: "hosting-web",
        group: "Hosting",
        name: "Website hosting",
        detail: hostingDetail(web),
        monthly: web.monthly,
    });
    monthlyLine({
        id: "hosting-api",
        group: "Hosting",
        name: "App's server (mobile API)",
        detail: hostingDetail(api),
        monthly: api.monthly,
    });

    // ---- accounts and data
    // Web and app share one Clerk instance; someone who uses both counts once,
    // which this doesn't know, so it is slightly high when people use both.
    const retainedUsers = learners * (inputs.retainedShare / 100);
    const clerkPlan =
        inputs.clerkPlan === "auto"
            ? retainedUsers > CLERK.includedUsers
                ? "pro"
                : "hobby"
            : inputs.clerkPlan;
    const clerkBase = clerkPlan === "hobby" ? 0 : clerkPlan === "pro" ? CLERK.pro : CLERK.proAnnual;
    const clerkExtra = clerkPlan === "hobby" ? 0 : clerkOverage(retainedUsers);
    monthlyLine({
        id: "clerk",
        group: "Accounts and data",
        name: "Sign-in (Clerk)",
        detail:
            `${count(retainedUsers)} retained users; ` +
            (clerkPlan === "hobby"
                ? "Hobby, free up to 50,000"
                : `${clerkPlan === "pro" ? "Pro, monthly" : "Pro, billed yearly"} ${money(clerkBase)}` +
                  (clerkExtra > 0 ? ` + ${money(clerkExtra)} for users past 50,000` : "")),
        monthly: clerkBase + clerkExtra,
    });

    const storageGb = (learners * inputs.accountsPerLearner * inputs.kbPerAccount * 1_000 + 5e6) / 1e9;
    // The busiest moment is a workshop or, with enough learners, an ordinary evening.
    const dailyLearners = (learners * inputs.activeDays) / 30.4;
    // Never more online than there are learners.
    const peakOnline = Math.min(learners, Math.max(inputs.workshopSize, dailyLearners * (inputs.peakShare / 100)));
    const peakOps = peakOnline * inputs.opsPerOnlineLearner;
    const db = database(inputs, storageGb, peakOps);
    const tierName = { m0: "M0, free", flex: "Flex", m10: "M10, Singapore" }[db.tier];
    monthlyLine({
        id: "database",
        group: "Accounts and data",
        name: "Database (MongoDB Atlas)",
        detail: `${tierName}: about ${storageGb < 1 ? `${Math.max(1, Math.round(storageGb * 1_000))} MB` : `${storageGb.toFixed(1)} GB`} stored, ${count(peakOps)} operations a second at the busiest`,
        monthly: db.monthly,
    });

    const email = EMAILJS[inputs.emailPlan];
    monthlyLine({
        id: "email",
        group: "Accounts and data",
        name: "Contact form email (EmailJS)",
        detail: `${inputs.emailPlan === "free" ? "Free" : "Personal"}: ${count(email.emails)} emails a month`,
        monthly: email.monthly,
    });

    // ---- apps and domain
    const yearlyLine = (line: Omit<LineItem, "monthly" | "yearly" | "cadence"> & { amount: number }) =>
        lines.push({
            id: line.id,
            group: line.group,
            name: line.name,
            detail: line.detail,
            monthly: line.amount / 12,
            yearly: line.amount,
            cadence: "year",
        });
    if (inputs.appleDeveloper) {
        yearlyLine({
            id: "apple",
            group: "Apps and domain",
            name: "Apple Developer Program",
            detail: `${money(APPLE_DEVELOPER_YEARLY)} a year, needed to publish the iOS app`,
            amount: APPLE_DEVELOPER_YEARLY,
        });
    }
    if (inputs.domain) {
        yearlyLine({
            id: "domain",
            group: "Apps and domain",
            name: "thelinkproject.org",
            detail: `Namecheap renewal, due 15 May 2027`,
            amount: DOMAIN_YEARLY,
        });
    }
    monthlyLine({
        id: "expo",
        group: "Apps and domain",
        name: "App builds (Expo EAS)",
        detail:
            inputs.expoPlan === "free"
                ? "Free: 15 Android and 15 iOS builds a month"
                : "Starter, with $45 of build credit",
        monthly: EXPO[inputs.expoPlan],
    });

    // ---- other costs
    let oneOff = 0;
    for (const other of inputs.others) {
        const amount = Math.max(0, other.amount || 0);
        const name = other.name.trim() || "Unnamed cost";
        if (other.every === "once") {
            oneOff += amount;
            lines.push({
                id: `other-${other.id}`,
                group: "Your other costs",
                name,
                detail: "Once",
                monthly: 0,
                yearly: amount,
                cadence: "once",
            });
        } else if (other.every === "year") {
            yearlyLine({
                id: `other-${other.id}`,
                group: "Your other costs",
                name,
                detail: "Every year",
                amount,
            });
        } else {
            monthlyLine({
                id: `other-${other.id}`,
                group: "Your other costs",
                name,
                detail: "Every month",
                monthly: amount,
            });
        }
    }

    // ---- safety margin, on everything that recurs
    const recurring = lines.reduce((sum, line) => sum + line.monthly, 0);
    if (inputs.contingency > 0) {
        monthlyLine({
            id: "margin",
            group: "Safety margin",
            name: `Safety margin (${formatCount(inputs.contingency)}%)`,
            detail: "For usage the estimates miss, retries, and price changes",
            monthly: recurring * (inputs.contingency / 100),
        });
    }

    const monthly = lines.reduce((sum, line) => sum + line.monthly, 0);
    const yearly = monthly * 12 + oneOff;

    // ---- the grant
    const remaining = inputs.grant - inputs.spent;
    const planCost = monthly * inputs.months + oneOff;
    const runwayMonths = monthly > 0 ? Math.max(0, remaining - oneOff) / monthly : Infinity;

    const tutorTurns = sessions * turnsPerSession;
    const geminiVoiceSessions = webSessions + (appOnCloud ? 0 : appSessions);
    const voiceRequestsPerDay = (geminiVoiceSessions * turnsPerSession * inputs.voiceChunks) / 30.4;

    const result: Estimate = {
        lines,
        monthly,
        yearly,
        oneOff,
        learners,
        perLearner: learners > 0 ? monthly / learners : 0,
        units: {
            assistantMessage: perMessage,
            speakingSession: textPerSession + webVoice,
            speakingSessionText: textPerSession,
            speakingSessionVoice: webVoice,
            lookup: perLookup,
        },
        usage: {
            assistantMessages,
            speakingSessions: sessions,
            tutorTurns,
            lookups,
            lookupsSent,
            voiceRequestsPerDay,
            geminiMonthly,
            retainedUsers,
            storageGb,
            peakOnline,
            peakOps,
        },
        web,
        api,
        clerkPlan,
        database: { tier: db.tier, monthly: db.monthly },
        grant: { remaining, planCost, left: remaining - planCost, runwayMonths },
        notices: [],
    };
    result.notices = notices(inputs, result, { fitsM0: db.fitsM0, fitsFlex: db.fitsFlex, money, p });
    return result;
}

// ------------------------------------------------------------ what to know

function notices(
    inputs: BudgetInputs,
    e: Estimate,
    ctx: { fitsM0: boolean; fitsFlex: boolean; money: (usd: number) => string; p: PricePeriod },
): Notice[] {
    const out: Notice[] = [];
    const { money } = ctx;

    // The tier's monthly cap is per billing account: past it, every key on it pauses until the 1st.
    const gemini = e.usage.geminiMonthly * (1 + inputs.contingency / 100);
    const tier = GEMINI_TIERS.find((t) => gemini <= t.cap);
    if (gemini > GEMINI_TIERS[0].cap) {
        out.push({
            id: "gemini-tier",
            level: "risk",
            title: tier ? `Needs Gemini ${tier.name}` : "Past Gemini's Tier 3 cap",
            body: tier
                ? `About ${money(gemini)} a month goes to the Gemini API. Tier 1 pauses every key on the billing account at ${money(GEMINI_TIERS[0].cap)} a month until the 1st. ${tier.name} (cap ${money(tier.cap)}) needs ${tier.howToReach}.`
                : `About ${money(gemini)} a month goes to the Gemini API, more than Tier 3's starting cap. Ask Google for a higher limit first.`,
        });
    }

    // The project's own cap and prepaid credit stop every key long before the tier's cap.
    if (inputs.geminiSpendCap > 0 && gemini > inputs.geminiSpendCap) {
        out.push({
            id: "gemini-cap",
            level: "risk",
            title: "Raise the Gemini spend cap",
            body: `The project caps Gemini at ${money(inputs.geminiSpendCap)} a month; this needs about ${money(gemini)}. Past the cap every key stops until the 1st. AI Studio → Spend → Edit spend cap.`,
        });
    }
    if (inputs.geminiCredit > 0 && gemini > inputs.geminiCredit) {
        const days = Math.max(0, Math.floor((inputs.geminiCredit / gemini) * 30.4));
        out.push({
            id: "gemini-credit",
            level: "risk",
            title:
                days < 1
                    ? "No Gemini credit left"
                    : `Gemini credit lasts about ${days} ${days === 1 ? "day" : "days"}`,
            body: `${money(inputs.geminiCredit)} prepaid, auto-reload off. When it runs out every key stops. AI Studio → Billing → Buy credits, or Set up auto-reload.`,
        });
    }

    const voicePerDay = VOICE_LIMITS.requestsPerDay * VOICE_LIMITS.models;
    if (e.usage.voiceRequestsPerDay > voicePerDay) {
        out.push({
            id: "voice-quota",
            level: "risk",
            title: `About ${formatCount(e.usage.voiceRequestsPerDay)} voice requests a day`,
            body: `Tier 1 allows ${VOICE_LIMITS.requestsPerDay} a day on each of the two voices (${voicePerDay} in all). Past that the tutor replies in text only. Ask Google for more: AI Studio → Rate limits.`,
        });
    }

    // A speaking learner makes about 3 voice requests a minute (a turn every ~40 s, 2 pieces each).
    const perSpeaker = 1.5 * Math.max(1, inputs.voiceChunks);
    const speakers = Math.floor((VOICE_LIMITS.requestsPerMinute * VOICE_LIMITS.models) / perSpeaker);
    if (inputs.speakingSessions > 0 && e.usage.peakOnline > speakers) {
        out.push({
            id: "voice-rpm",
            level: "watch",
            title: `Only about ${speakers} learners can speak at once`,
            body: `Tier 1 allows ${VOICE_LIMITS.requestsPerMinute} voice requests a minute per voice. With ${formatCount(e.usage.peakOnline)} online together, the rest get text-only replies. Stagger speaking practice at workshops.`,
        });
    }

    for (const [h, name] of [
        [e.web, "website"],
        [e.api, "app's server"],
    ] as const) {
        if (h.overHobby.length === 0) continue;
        if (h.plan === "hobby") {
            out.push({
                id: `hobby-${name}`,
                level: "risk",
                title: `The ${name} outgrows Vercel Hobby`,
                body: `This goes past Hobby's ${h.overHobby.join(", ")} allowance. Hobby can't buy more: Vercel pauses the project until 30 days have passed. Pro would cost about ${money(VERCEL_PRO.seat + Math.max(0, h.usageCost - VERCEL_PRO.usageCredit))} a month.`,
            });
        } else {
            out.push({
                id: `pro-${name}`,
                level: "info",
                title: `The ${name} needs Vercel Pro`,
                body: `Hobby's ${h.overHobby.join(", ")} allowance runs out at this size, so the ${name} is priced on Pro. Each Vercel team has its own allowance; the website and the app's server are in different teams.`,
            });
        }
    }

    if (e.clerkPlan === "hobby" && e.usage.retainedUsers > CLERK.includedUsers) {
        out.push({
            id: "clerk",
            level: "risk",
            title: "Past Clerk Hobby's 50,000 users",
            body: "Clerk gives one month's grace, then the plan must be upgraded. Pro is $25 a month plus $0.02 for each retained user past 50,000.",
        });
    }

    if (e.database.tier === "m0" && !ctx.fitsM0) {
        out.push({
            id: "m0",
            level: e.usage.storageGb > ATLAS.m0.storageGb ? "risk" : "watch",
            title: "Too much for the free database",
            body:
                e.usage.storageGb > ATLAS.m0.storageGb
                    ? `About ${e.usage.storageGb.toFixed(2)} GB against M0's 0.5 GB. When it's full, every save fails: progress, sign-ups, survey answers.`
                    : `About ${formatCount(e.usage.peakOps)} operations a second at the busiest against M0's 100. M0 slows down rather than failing, so a full workshop feels sluggish.`,
        });
    } else if (e.database.tier === "flex" && !ctx.fitsFlex) {
        out.push({
            id: "flex",
            level: "risk",
            title: "Too much for Atlas Flex",
            body: "Flex holds 5 GB and 500 operations a second. Move to M10.",
        });
    } else if (e.database.tier === "m10" && e.usage.peakOps > 1_000) {
        out.push({
            id: "m10",
            level: "watch",
            title: "The database may need more than an M10",
            body: `About ${formatCount(e.usage.peakOps)} operations a second at the busiest. Atlas sets no fixed limit on M10, but it is a small machine (2 vCPUs); watch its metrics and budget for a larger tier.`,
        });
    }

    if (Math.min(inputs.workshopSize, e.learners) >= 15) {
        out.push({
            id: "signin",
            level: "info",
            title: "Workshops: stagger sign-ins",
            body: "Clerk lets one internet address start 5 sign-ins every 10 seconds, and a room on one Wi-Fi is one address. Sign learners in before they arrive, or a table at a time. Money doesn't raise this limit.",
        });
    }

    if (inputs.contactEmails > EMAILJS[inputs.emailPlan].emails) {
        out.push({
            id: "email",
            level: "watch",
            title: "The contact form runs out of emails",
            body: "EmailJS drops messages past the month's quota rather than charging. Move to a bigger plan.",
        });
    }

    if (inputs.assistantModel === "gemini-3.1-flash-lite") {
        const later = assistantMessageCost(inputs, "gemini-3.5-flash-lite");
        const change = e.units.assistantMessage > 0 ? (later / e.units.assistantMessage - 1) * 100 : 0;
        out.push({
            id: "flash-lite",
            level: "info",
            title: "The assistant's model can retire on 7 May 2027",
            body: `Google's named replacement, 3.5 Flash-Lite, would make each message ${change >= 0 ? `${Math.round(change)}% dearer` : `${Math.round(-change)}% cheaper`} (${money(later * e.usage.assistantMessages)} a month here instead of ${money(e.units.assistantMessage * e.usage.assistantMessages)}). Switch the model under "LINK Assistant" to see it.`,
        });
    }

    if (ctx.p === "intro") {
        out.push({
            id: "intro",
            level: "watch",
            title: "These are December's prices",
            body: "Google's introductory prices end on 31 December 2026. From 1 January the tutor's model and voices cost twice as much. Switch to 2027 prices for anything past this month.",
        });
    }

    if (e.web.plan === "hobby" || e.api.plan === "hobby") {
        out.push({
            id: "hobby-terms",
            level: "info",
            title: "Vercel Hobby is for non-commercial use",
            body: "A free, volunteer-run learning site should fit, but if anyone involved is paid, Vercel's terms point to Pro. Hobby also keeps logs for an hour only.",
        });
    }

    return out;
}

export type Milestone = { date: string; title: string; body: string };

export const MILESTONES: Milestone[] = [
    {
        date: "18 Dec 2026",
        title: "Old preview voices can shut down",
        body: "Gemini 3.1 Flash TTS and the 2.5 TTS previews. They are only fallbacks on the live site and app, but the app's local Cloud TTS setup reads with 3.1.",
    },
    {
        date: "1 Jan 2027",
        title: "Introductory prices end",
        body: "Gemini 3.8 Flash goes from $0.75 to $1.50 per million tokens in and $3.75 to $7.50 out; 3.8 Flash-Lite TTS from $6 to $12 per million audio tokens.",
    },
    {
        date: "6 Jan 2027",
        title: "OpenAI's lesson voice is removed",
        body: "gpt-4o-mini-tts, used only by the unlinked legacy lessons, whose OpenAI key has had no credit since 4 November.",
    },
    {
        date: "Jan 2027",
        title: "Some MongoDB Atlas prices rise",
        body: "MongoDB says some prices increase between 1 January and 1 February 2027. The free M0 tier is not affected.",
    },
    {
        date: "7 May 2027",
        title: "The assistant's model can retire",
        body: "Earliest shutdown of Gemini 3.1 Flash-Lite. Its named replacement is 3.5 Flash-Lite.",
    },
    {
        date: "15 May 2027",
        title: "thelinkproject.org renews",
        body: "Namecheap, $18.98 plus a $0.20 ICANN fee.",
    },
];

// ------------------------------------------------------------ the grant's reach

/**
 * The most learners the remaining grant pays for over the planning period,
 * keeping this scenario's split between website and app. Costs only rise with
 * learners, so a binary search finds it.
 */
export function learnersTheGrantCovers(inputs: BudgetInputs): number {
    const total = inputs.webLearners + inputs.appLearners;
    const appShare = total > 0 ? inputs.appLearners / total : 0;
    const remaining = inputs.grant - inputs.spent;
    const fits = (n: number) => {
        const appLearners = Math.round(n * appShare);
        const e = estimate({ ...inputs, appLearners, webLearners: n - appLearners });
        return e.grant.planCost <= remaining;
    };
    if (!fits(0)) return 0;
    let low = 0;
    let high = 1;
    while (fits(high)) {
        if (high >= 100_000_000) return high;
        low = high;
        high *= 2;
    }
    while (high - low > 1) {
        const mid = Math.floor((low + high) / 2);
        if (fits(mid)) low = mid;
        else high = mid;
    }
    return low;
}
