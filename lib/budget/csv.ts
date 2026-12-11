/**
 * The planner as a spreadsheet: one row per cost, then the totals, the grant
 * and the scenario, so it can be pasted straight into the funding tracker.
 * Amounts are numbers in the planner's currency, without symbols, so a sheet
 * can add them up.
 */

import type { BudgetInputs } from "./defaults";
import type { Estimate } from "./model";
import { PRICES_CHECKED } from "./prices";

function cell(value: string | number): string {
    const text = typeof value === "number" ? String(Math.round(value * 100) / 100) : value;
    // Quote everything that could break a row, and stop a sheet reading a
    // typed-in name such as "=HYPERLINK(...)" as a formula.
    const safe = /^[=+\-@\t\r]/.test(text) && typeof value === "string" ? `'${text}` : text;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(inputs: BudgetInputs, estimate: Estimate, learnersCovered: number): string {
    const fx = inputs.currency === "SGD" ? inputs.fx : 1;
    const c = inputs.currency;
    const rows: (string | number)[][] = [
        [`LINK Cost Planner, prices checked ${PRICES_CHECKED}`],
        [],
        ["Group", "Cost", "How it's worked out", `Per month (${c})`, `Per year (${c})`, "Billed"],
        ...estimate.lines.map((line) => [
            line.group,
            line.name,
            line.detail,
            line.monthly * fx,
            line.yearly * fx,
            { month: "Monthly", year: "Yearly", once: "Once" }[line.cadence],
        ]),
        ["Total", "", "", estimate.monthly * fx, estimate.yearly * fx, ""],
        [],
        ["Grant", `Amount (${c})`],
        ["Grant", inputs.grant * fx],
        ["Already spent", inputs.spent * fx],
        ["Left", estimate.grant.remaining * fx],
        [`Cost of the next ${inputs.months} months`, estimate.grant.planCost * fx],
        ["Left after that", estimate.grant.left * fx],
        [
            "Months the grant lasts at this rate",
            Number.isFinite(estimate.grant.runwayMonths) ? estimate.grant.runwayMonths : "No end",
        ],
        [`Learners the grant covers for ${inputs.months} months`, learnersCovered],
        [],
        ["Scenario", "Value"],
        ["Learners on the website each month", inputs.webLearners],
        ["Learners on the app each month", inputs.appLearners],
        ["Days each learner uses LINK in a month", inputs.activeDays],
        ["LINK Assistant messages a day (website)", inputs.assistantMessages],
        ["Speaking practice sessions a day", inputs.speakingSessions],
        ["Word look-ups a day (app)", inputs.lookups],
        ["Prices", inputs.period === "2027" ? "From 1 January 2027" : "Introductory, until 31 December 2026"],
        ...(inputs.currency === "SGD" ? [["US dollars to Singapore dollars", inputs.fx]] : []),
    ];
    return rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
