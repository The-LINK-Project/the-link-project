/**
 * A planner's numbers in its address, so a link to /budget?webLearners=5000
 * opens with them. Only values that differ from the defaults are written, and
 * everything read back is checked: the address is typed by anyone.
 */

import { DEFAULT_INPUTS, type BudgetInputs, type Cadence, type OtherCost } from "./defaults";

const CHOICES: Partial<Record<keyof BudgetInputs, readonly string[]>> = {
    period: ["2027", "intro"],
    currency: ["USD", "SGD"],
    assistantModel: ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"],
    webVoice: ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"],
    appVoice: ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts", "cloud-3.1-flash-tts"],
    webPlan: ["auto", "hobby", "pro"],
    apiPlan: ["auto", "hobby", "pro"],
    clerkPlan: ["auto", "hobby", "pro", "pro-annual"],
    databasePlan: ["auto", "m0", "flex", "m10"],
    emailPlan: ["free", "personal"],
    expoPlan: ["free", "starter"],
};

const CADENCES: readonly Cadence[] = ["month", "year", "once"];
const MAX_NUMBER = 1_000_000_000;
const MAX_OTHERS = 30;

export function encodeInputs(inputs: BudgetInputs): string {
    const params = new URLSearchParams();
    for (const key of Object.keys(DEFAULT_INPUTS) as (keyof BudgetInputs)[]) {
        if (key === "others") continue;
        const value = inputs[key];
        if (value === DEFAULT_INPUTS[key]) continue;
        params.set(key, typeof value === "boolean" ? (value ? "1" : "0") : String(value));
    }
    if (inputs.others.length > 0) {
        params.set("others", JSON.stringify(inputs.others.map((o) => [o.name, o.amount, o.every])));
    }
    return params.toString();
}

export function decodeInputs(search: string): BudgetInputs {
    const params = new URLSearchParams(search);
    const result: BudgetInputs = { ...DEFAULT_INPUTS, others: [] };
    const target = result as Record<keyof BudgetInputs, unknown>;
    for (const key of Object.keys(DEFAULT_INPUTS) as (keyof BudgetInputs)[]) {
        if (key === "others") continue;
        const raw = params.get(key);
        if (raw === null) continue;
        const fallback = DEFAULT_INPUTS[key];
        const choices = CHOICES[key];
        if (choices) {
            if (choices.includes(raw)) target[key] = raw;
        } else if (typeof fallback === "boolean") {
            if (raw === "1" || raw === "0") target[key] = raw === "1";
        } else if (typeof fallback === "number") {
            const value = Number(raw);
            if (Number.isFinite(value)) target[key] = Math.min(MAX_NUMBER, Math.max(0, value));
        }
    }
    result.others = decodeOthers(params.get("others"));
    return result;
}

function decodeOthers(raw: string | null): OtherCost[] {
    if (!raw) return [];
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return [];
    }
    if (!Array.isArray(parsed)) return [];
    const others: OtherCost[] = [];
    for (const item of parsed.slice(0, MAX_OTHERS)) {
        if (!Array.isArray(item)) continue;
        const [name, amount, every] = item;
        if (typeof name !== "string" || typeof amount !== "number" || !Number.isFinite(amount)) continue;
        if (!CADENCES.includes(every)) continue;
        others.push({
            id: `${others.length}`,
            name: name.slice(0, 80),
            amount: Math.min(MAX_NUMBER, Math.max(0, amount)),
            every,
        });
    }
    return others;
}
