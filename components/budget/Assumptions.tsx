"use client";

import { ChevronDown } from "lucide-react";
import { DEFAULT_INPUTS, type BudgetInputs } from "@/lib/budget/defaults";
import { CheckField, NumberField, SelectField, focusRing } from "./fields";

type NumericKey = {
    [K in keyof BudgetInputs]: BudgetInputs[K] extends number ? K : never;
}[keyof BudgetInputs];
type BooleanKey = {
    [K in keyof BudgetInputs]: BudgetInputs[K] extends boolean ? K : never;
}[keyof BudgetInputs];
type ChoiceKey = {
    [K in keyof BudgetInputs]: BudgetInputs[K] extends string ? K : never;
}[keyof BudgetInputs];

/** Where a default comes from, so a reader knows how far to trust it. */
type Basis = "measured" | "estimate" | "price" | "setting";

type Spec =
    | {
          kind: "number";
          key: NumericKey;
          label: string;
          unit?: string;
          step?: number;
          max?: number;
          basis: Basis;
          note: string;
      }
    | {
          kind: "select";
          key: ChoiceKey;
          label: string;
          options: { value: string; label: string }[];
          basis: Basis;
          note: string;
      }
    | { kind: "check"; key: BooleanKey; label: string; basis: Basis; note: string };

type Group = { id: string; title: string; specs: Spec[] };

const PLAN_OPTIONS = [
    { value: "auto", label: "Cheapest that fits" },
    { value: "hobby", label: "Hobby (free)" },
    { value: "pro", label: "Pro ($20/mo + usage)" },
];

/** Every assumption, in the planner's groups. Measured on 10 Dec 2026. */
export const ASSUMPTION_GROUPS: Group[] = [
    {
        id: "assistant",
        title: "Assistant",
        specs: [
            {
                kind: "select",
                key: "assistantModel",
                label: "Model",
                options: [
                    { value: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash-Lite (live)" },
                    { value: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite (replacement)" },
                ],
                basis: "setting",
                note: "3.1 can retire from 7 May 2027.",
            },
            {
                kind: "number",
                key: "messagesPerChat",
                label: "Messages per chat",
                basis: "estimate",
                note: "Each message resends the chat so far (max 40), so long chats cost more.",
            },
            {
                kind: "number",
                key: "assistantSystemTokens",
                label: "System prompt",
                unit: "tokens",
                basis: "measured",
                note: "363 tokens.",
            },
            {
                kind: "number",
                key: "learnerMessageTokens",
                label: "Learner message",
                unit: "tokens",
                basis: "measured",
                note: "About 20 tokens.",
            },
            {
                kind: "number",
                key: "assistantReplyTokens",
                label: "Reply",
                unit: "tokens",
                max: 800,
                basis: "measured",
                note: "178 on average. Capped at 800.",
            },
        ],
    },
    {
        id: "tutor",
        title: "Speaking tutor",
        specs: [
            {
                kind: "number",
                key: "tutorTurns",
                label: "Replies per session",
                basis: "measured",
                note: "8 in a four-goal lesson.",
            },
            {
                kind: "number",
                key: "draftInputTokens",
                label: "Input per reply",
                unit: "tokens",
                step: 50,
                basis: "measured",
                note: "802 at the start, about 1,320 by the end.",
            },
            {
                kind: "number",
                key: "draftOutputTokens",
                label: "Output per reply",
                unit: "tokens",
                basis: "measured",
                note: "65 in Bengali, 70 in Tamil.",
            },
            {
                kind: "number",
                key: "thinkingTokens",
                label: "Thinking per request",
                unit: "tokens",
                step: 10,
                basis: "measured",
                note: "None at “low” thinking. Billed as output.",
            },
            {
                kind: "number",
                key: "recordingSeconds",
                label: "Learner's answer",
                unit: "s",
                max: 30,
                basis: "estimate",
                note: "Max 30 s. 32 tokens a second.",
            },
            {
                kind: "number",
                key: "rewriteShare",
                label: "Replies rewritten",
                unit: "%",
                max: 100,
                basis: "estimate",
                note: "When a reply uses English the lesson hasn't taught. 0 of 16 measured.",
            },
            {
                kind: "select",
                key: "webVoice",
                label: "Website voice",
                options: [
                    { value: "gemini-3.8-flash-lite-tts", label: "3.8 Flash-Lite TTS (live)" },
                    { value: "gemini-3.8-flash-tts", label: "3.8 Flash TTS (fallback)" },
                ],
                basis: "setting",
                note: "Flash TTS takes over when Flash-Lite's daily quota runs out. 50% dearer.",
            },
            {
                kind: "select",
                key: "appVoice",
                label: "App voice",
                options: [
                    { value: "gemini-3.8-flash-lite-tts", label: "3.8 Flash-Lite TTS (live)" },
                    { value: "gemini-3.8-flash-tts", label: "3.8 Flash TTS (fallback)" },
                    { value: "cloud-3.1-flash-tts", label: "Cloud TTS, 3.1 Flash" },
                ],
                basis: "setting",
                note: "Production has no Cloud TTS key, so it uses the Gemini API voice.",
            },
            {
                kind: "number",
                key: "speechSeconds",
                label: "Speech per reply",
                unit: "s",
                basis: "measured",
                note: "22.7 s for the opening, about 10 s after. 25 tokens a second.",
            },
            {
                kind: "number",
                key: "voiceTextTokens",
                label: "Text per reply",
                unit: "tokens",
                basis: "measured",
                note: "70 tokens for a 308-character opening.",
            },
            {
                kind: "number",
                key: "voiceOverhead",
                label: "Voice retries",
                unit: "%",
                basis: "estimate",
                note: "One retry on failure, and a second voice if the first stalls for 12 s.",
            },
            {
                kind: "number",
                key: "voiceChunks",
                label: "Voice requests per reply",
                step: 0.5,
                max: 3,
                basis: "estimate",
                note: "Up to 3 pieces at once. Counts toward the daily quota, not the bill.",
            },
        ],
    },
    {
        id: "lookups",
        title: "Look-ups",
        specs: [
            {
                kind: "number",
                key: "lookupInputTokens",
                label: "Input",
                unit: "tokens",
                basis: "measured",
                note: "330 tokens.",
            },
            {
                kind: "number",
                key: "lookupOutputTokens",
                label: "Output",
                unit: "tokens",
                basis: "measured",
                note: "15 to 22 tokens.",
            },
            {
                kind: "number",
                key: "lookupCacheShare",
                label: "From cache",
                unit: "%",
                max: 100,
                basis: "estimate",
                note: "The same word in the same sentence shares one answer. Rises with more learners.",
            },
        ],
    },
    {
        id: "hosting",
        title: "Hosting",
        specs: [
            {
                kind: "select",
                key: "webPlan",
                label: "Website plan",
                options: PLAN_OPTIONS,
                basis: "setting",
                note: "Singapore (sin1). Its current plan wasn't visible.",
            },
            {
                kind: "select",
                key: "apiPlan",
                label: "App server plan",
                options: PLAN_OPTIONS,
                basis: "setting",
                note: "Hobby today, in its own team, in Washington (iad1).",
            },
            {
                kind: "number",
                key: "pageViews",
                label: "Pages / learner / day",
                basis: "estimate",
                note: "Also the analytics events. Hobby includes 50,000 a month.",
            },
            {
                kind: "number",
                key: "cdnRequests",
                label: "Files / learner / day",
                step: 10,
                basis: "estimate",
                note: "Scripts, images, fonts, audio. Hobby includes 1M a month.",
            },
            {
                kind: "number",
                key: "transferMb",
                label: "Download / learner / day",
                unit: "MB",
                step: 0.5,
                basis: "estimate",
                note: "The tutor's voice is counted separately.",
            },
            {
                kind: "number",
                key: "appCalls",
                label: "App requests / day",
                basis: "estimate",
                note: "Saving progress, loading the profile.",
            },
            {
                kind: "number",
                key: "turnSeconds",
                label: "Server time per turn",
                unit: "s",
                basis: "measured",
                note: "About 2 s to reply, 2.5 s to transcribe, 4 s to voice.",
            },
            {
                kind: "number",
                key: "functionMemoryGb",
                label: "Function memory",
                unit: "GB",
                step: 0.5,
                basis: "setting",
                note: "Vercel's default. Billed while waiting, too.",
            },
            {
                kind: "number",
                key: "imageTransformations",
                label: "Image resizes / month",
                step: 100,
                basis: "estimate",
                note: "Each size is made once and kept 31 days. Hobby includes 5,000.",
            },
        ],
    },
    {
        id: "accounts",
        title: "Accounts & data",
        specs: [
            {
                kind: "select",
                key: "clerkPlan",
                label: "Clerk plan",
                options: [
                    { value: "auto", label: "Cheapest that fits" },
                    { value: "hobby", label: "Hobby (free to 50k)" },
                    { value: "pro", label: "Pro ($25/mo)" },
                    { value: "pro-annual", label: "Pro, yearly ($20/mo)" },
                ],
                basis: "setting",
                note: "Pro adds longer sessions and two-step sign-in.",
            },
            {
                kind: "number",
                key: "retainedShare",
                label: "Users Clerk bills",
                unit: "%",
                max: 100,
                basis: "estimate",
                note: "Only users who return a day or more after signing up.",
            },
            {
                kind: "select",
                key: "databasePlan",
                label: "Atlas plan",
                options: [
                    { value: "auto", label: "Cheapest that fits" },
                    { value: "m0", label: "M0 (free, 0.5 GB)" },
                    { value: "flex", label: "Flex ($8–30, 5 GB)" },
                    { value: "m10", label: "M10 Singapore ($64.80)" },
                ],
                basis: "setting",
                note: "One database for the website and the app.",
            },
            {
                kind: "number",
                key: "workshopSize",
                label: "Biggest workshop",
                unit: "people",
                basis: "setting",
                note: "Learners online at once.",
            },
            {
                kind: "number",
                key: "peakShare",
                label: "Online at peak",
                unit: "%",
                max: 100,
                basis: "estimate",
                note: "Share of a day's learners online together.",
            },
            {
                kind: "number",
                key: "opsPerOnlineLearner",
                label: "DB ops / s / learner",
                step: 0.1,
                basis: "estimate",
                note: "Per learner online. Each AI request adds two rate-limit writes.",
            },
            {
                kind: "number",
                key: "accountsPerLearner",
                label: "Accounts / learner",
                step: 0.5,
                basis: "estimate",
                note: "Includes sign-ups who didn't come back.",
            },
            {
                kind: "number",
                key: "kbPerAccount",
                label: "Data / account",
                unit: "KB",
                basis: "measured",
                note: "2.1 MB for 141 accounts.",
            },
            {
                kind: "number",
                key: "contactEmails",
                label: "Contact emails / month",
                basis: "estimate",
                note: "EmailJS free sends 200.",
            },
            {
                kind: "select",
                key: "emailPlan",
                label: "EmailJS plan",
                options: [
                    { value: "free", label: "Free (200/mo)" },
                    { value: "personal", label: "Personal ($9, 2,000/mo)" },
                ],
                basis: "setting",
                note: "Past the quota, emails are dropped.",
            },
            {
                kind: "select",
                key: "expoPlan",
                label: "Expo EAS plan",
                options: [
                    { value: "free", label: "Free (15 + 15 builds)" },
                    { value: "starter", label: "Starter ($19/mo)" },
                ],
                basis: "setting",
                note: "Free builds wait in a slower queue.",
            },
            {
                kind: "check",
                key: "appleDeveloper",
                label: "iOS app",
                basis: "price",
                note: "$99 a year. Non-profits can ask Apple to waive it.",
            },
            {
                kind: "check",
                key: "domain",
                label: "Domain",
                basis: "price",
                note: "thelinkproject.org renews 15 May 2027.",
            },
        ],
    },
    {
        id: "gemini",
        title: "Gemini account",
        specs: [
            {
                kind: "number",
                key: "geminiSpendCap",
                label: "Monthly spend cap",
                unit: "US$",
                step: 10,
                basis: "setting",
                note: "0 means none. Today S$10 (about US$7.74), set in AI Studio → Spend.",
            },
            {
                kind: "number",
                key: "geminiCredit",
                label: "Prepaid credit left",
                unit: "US$",
                step: 10,
                basis: "price",
                note: "0 means not tracked. S$26.51 (about US$20.52) on 11 Dec 2026, auto-reload off.",
            },
        ],
    },
    {
        id: "margin",
        title: "Margin & FX",
        specs: [
            {
                kind: "number",
                key: "contingency",
                label: "Safety margin",
                unit: "%",
                basis: "setting",
                note: "On every recurring cost.",
            },
            {
                kind: "number",
                key: "fx",
                label: "S$ per US$",
                step: 0.01,
                basis: "price",
                note: "Wise mid-market. Every bill is in US$.",
            },
        ],
    },
];

const BASIS: Record<Basis, { label: string; className: string }> = {
    measured: { label: "Measured", className: "text-(--b-mint)" },
    estimate: { label: "Estimate", className: "text-(--b-amber)" },
    price: { label: "Price", className: "text-[#7cc4f2]" },
    setting: { label: "Setting", className: "text-(--b-soft)" },
};

function Note({ basis, note }: { basis: Basis; note: string }) {
    const tag = BASIS[basis];
    return (
        <>
            <span className={`budget-mono mb-0.5 block text-[11px] font-semibold uppercase ${tag.className}`}>
                {tag.label}
            </span>
            {note}
        </>
    );
}

export function Assumptions({
    inputs,
    set,
}: {
    inputs: BudgetInputs;
    set: <K extends keyof BudgetInputs>(key: K, value: BudgetInputs[K]) => void;
}) {
    return (
        <div className="divide-y divide-(--b-line) overflow-hidden rounded-xl border border-(--b-line) bg-(--b-panel)">
            {ASSUMPTION_GROUPS.map((group) => {
                const changed = group.specs.filter((spec) => inputs[spec.key] !== DEFAULT_INPUTS[spec.key]);
                return (
                    <details key={group.id} className="group/assumption">
                        <summary
                            className={`${focusRing} flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.03] sm:px-5 [&::-webkit-details-marker]:hidden`}
                        >
                            <span className="min-w-0 flex-1 text-[15px] font-semibold text-(--b-text)">
                                {group.title}
                            </span>
                            {changed.length > 0 ? (
                                <span className="budget-mono shrink-0 rounded bg-(--b-mint)/12 px-1.5 py-0.5 text-[11px] font-semibold text-(--b-mint)">
                                    {changed.length} changed
                                </span>
                            ) : null}
                            <ChevronDown
                                aria-hidden
                                className="size-4 shrink-0 text-(--b-faint) transition-transform duration-200 group-open/assumption:rotate-180"
                            />
                        </summary>
                        <div className="grid gap-x-5 gap-y-4 border-t border-(--b-line) bg-black/20 px-4 py-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-3">
                            {group.specs.map((spec) => {
                                const isChanged = inputs[spec.key] !== DEFAULT_INPUTS[spec.key];
                                const action = isChanged ? (
                                    <button
                                        type="button"
                                        onClick={() => set(spec.key, DEFAULT_INPUTS[spec.key])}
                                        aria-label={`Reset ${spec.label.toLowerCase()}`}
                                        className={`${focusRing} ml-auto shrink-0 rounded text-[12px] font-semibold text-(--b-mint) hover:underline`}
                                    >
                                        Reset
                                    </button>
                                ) : null;
                                const tip = <Note basis={spec.basis} note={spec.note} />;
                                if (spec.kind === "number") {
                                    return (
                                        <NumberField
                                            key={spec.key}
                                            label={spec.label}
                                            action={action}
                                            tip={tip}
                                            unit={spec.unit}
                                            step={spec.step}
                                            max={spec.max}
                                            value={inputs[spec.key]}
                                            onChange={(value) => set(spec.key, value)}
                                        />
                                    );
                                }
                                if (spec.kind === "select") {
                                    return (
                                        <SelectField
                                            key={spec.key}
                                            label={spec.label}
                                            action={action}
                                            tip={tip}
                                            value={inputs[spec.key] as string}
                                            options={spec.options}
                                            onChange={(value) => set(spec.key, value as never)}
                                        />
                                    );
                                }
                                return (
                                    <CheckField
                                        key={spec.key}
                                        label={spec.label}
                                        tip={tip}
                                        checked={inputs[spec.key]}
                                        onChange={(value) => set(spec.key, value)}
                                    />
                                );
                            })}
                        </div>
                    </details>
                );
            })}
        </div>
    );
}
