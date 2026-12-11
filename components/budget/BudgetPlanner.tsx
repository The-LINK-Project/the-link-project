"use client";

import {
    ArrowUpRight,
    Check,
    ChevronDown,
    Download,
    Link2,
    Plus,
    RotateCcw,
    SlidersHorizontal,
    TriangleAlert,
    X,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { toCsv } from "@/lib/budget/csv";
import {
    DEFAULT_INPUTS,
    PRESETS,
    type BudgetInputs,
    type Cadence,
    type OtherCost,
} from "@/lib/budget/defaults";
import {
    MILESTONES,
    estimate as runEstimate,
    formatCount,
    formatMoney,
    learnersTheGrantCovers,
    type Estimate,
    type Group,
    type Notice,
} from "@/lib/budget/model";
import { GOOGLE_PLAY_ONE_TIME, PRICES_CHECKED, SOURCES } from "@/lib/budget/prices";
import { decodeInputs, encodeInputs } from "@/lib/budget/share";
import { Assumptions } from "./Assumptions";
import { NumberField, Segmented, Tip, focusRing } from "./fields";

const GROUP_ORDER: Group[] = [
    "AI",
    "Hosting",
    "Accounts and data",
    "Apps and domain",
    "Your other costs",
    "Safety margin",
];

/** What the front of the page asks for. Everything else has a default. */
const HERO_KEYS = [
    "webLearners",
    "appLearners",
    "activeDays",
    "assistantMessages",
    "speakingSessions",
] as const satisfies readonly (keyof BudgetInputs)[];

const SCENARIO_KEYS = [...HERO_KEYS, "lookups"] as const;

/** Eases a number to its new value, so a total that changes is seen to change. */
function useTween(target: number, duration = 450) {
    const [shown, setShown] = useState(target);
    const from = useRef(target);
    const frame = useRef(0);
    useEffect(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const start = performance.now();
        const begin = from.current;
        if (reduce || !Number.isFinite(target) || !Number.isFinite(begin)) {
            from.current = target;
            setShown(target);
            return;
        }
        const step = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(2, -10 * t);
            const value = begin + (target - begin) * (t === 1 ? 1 : eased);
            from.current = value;
            setShown(value);
            if (t < 1) frame.current = requestAnimationFrame(step);
        };
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame.current);
    }, [target, duration]);
    return shown;
}

function months(value: number): string {
    if (!Number.isFinite(value)) return "Forever";
    if (value < 1) return "< 1 month";
    if (value >= 120) return "10+ years";
    const rounded = value < 10 ? Math.round(value * 10) / 10 : Math.round(value);
    return `${rounded.toLocaleString("en-US")} ${rounded === 1 ? "month" : "months"}`;
}

/** Settings changed away from their defaults that the front of the page doesn't show. */
function hiddenChanges(inputs: BudgetInputs): number {
    let count = inputs.others.length > 0 ? 1 : 0;
    for (const key of Object.keys(DEFAULT_INPUTS) as (keyof BudgetInputs)[]) {
        if (key === "others" || (HERO_KEYS as readonly string[]).includes(key)) continue;
        if (inputs[key] !== DEFAULT_INPUTS[key]) count += 1;
    }
    return count;
}

export default function BudgetPlanner() {
    const [inputs, setInputs] = useState<BudgetInputs>(DEFAULT_INPUTS);
    const [advanced, setAdvanced] = useState(false);
    const [copied, setCopied] = useState(false);
    const loaded = useRef(false);

    // The address can carry a scenario someone shared (see lib/budget/share.ts).
    useEffect(() => {
        if (window.location.search) setInputs(decodeInputs(window.location.search));
        loaded.current = true;
    }, []);

    useEffect(() => {
        if (!loaded.current) return;
        const timer = setTimeout(() => {
            const query = encodeInputs(inputs);
            const url = `${window.location.pathname}${query ? `?${query}` : ""}`;
            window.history.replaceState(window.history.state, "", url);
        }, 250);
        return () => clearTimeout(timer);
    }, [inputs]);

    const set = useCallback(<K extends keyof BudgetInputs>(key: K, value: BudgetInputs[K]) => {
        setInputs((current) => ({ ...current, [key]: value }));
    }, []);

    const result = useMemo(() => runEstimate(inputs), [inputs]);
    const covered = useMemo(() => learnersTheGrantCovers(inputs), [inputs]);
    const money = useCallback(
        (usd: number) => formatMoney(usd, inputs.currency, inputs.fx),
        [inputs.currency, inputs.fx],
    );
    const unit = (usd: number) => formatMoney(usd, inputs.currency, inputs.fx, true);
    const changed = hiddenChanges(inputs);

    const download = () => {
        const csv = toCsv(inputs, result, covered);
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `link-costs-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
    };

    const copyLink = async () => {
        const query = encodeInputs(inputs);
        const url = `${window.location.origin}${window.location.pathname}${query ? `?${query}` : ""}`;
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2_000);
        } catch {
            window.prompt("Copy this link", url);
        }
    };

    // Opening Advanced brings it into view; it starts below the fold.
    const advancedRef = useRef<HTMLDivElement>(null);
    const opened = useRef(false);
    useEffect(() => {
        if (!advanced) {
            opened.current = false;
            return;
        }
        if (opened.current) return;
        opened.current = true;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        requestAnimationFrame(() => {
            const node = advancedRef.current;
            if (!node || node.getBoundingClientRect().top < window.innerHeight * 0.8) return;
            node.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        });
    }, [advanced]);

    // The totals bar shows once the big figures have scrolled away.
    const figuresRef = useRef<HTMLDivElement>(null);
    const [figuresVisible, setFiguresVisible] = useState(true);
    useEffect(() => {
        const node = figuresRef.current;
        if (!node) return;
        const observer = new IntersectionObserver(([entry]) => setFiguresVisible(entry.isIntersecting));
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    return (
        <main data-budget className="min-h-svh px-4 font-body text-(--b-text) sm:px-6 lg:px-10">
            {/* ------------------------------------------------ top bar */}
            <div className="flex h-14 items-center gap-3 border-b border-(--b-line)">
                <Link
                    href="/"
                    aria-label="The LINK Project home"
                    className={`${focusRing} -m-1 shrink-0 rounded-md p-1`}
                >
                    <Image src="/assets/link_green.png" alt="" width={24} height={24} className="size-6" />
                </Link>
                <h1 className="font-heading text-[17px] font-bold tracking-tight">Cost Planner</h1>
                <span className="budget-mono hidden rounded border border-(--b-line-strong) px-1.5 py-px text-[10px] font-semibold uppercase tracking-[0.1em] text-(--b-faint) sm:inline">
                    Internal
                </span>
                <div className="ml-auto flex items-center gap-1">
                    <BarButton label="Download CSV" short="CSV" onClick={download}>
                        <Download className="size-4" aria-hidden />
                    </BarButton>
                    <BarButton
                        label={copied ? "Link copied" : "Copy link"}
                        short={copied ? "Copied" : "Share"}
                        onClick={copyLink}
                    >
                        {copied ? (
                            <Check className="size-4 text-(--b-mint)" aria-hidden />
                        ) : (
                            <Link2 className="size-4" aria-hidden />
                        )}
                    </BarButton>
                    <BarButton
                        label="Reset everything"
                        short="Reset"
                        onClick={() => setInputs(DEFAULT_INPUTS)}
                    >
                        <RotateCcw className="size-4" aria-hidden />
                    </BarButton>
                </div>
            </div>

            {/* ------------------------------------------------ the simple view */}
            <section
                aria-label="Estimate"
                className="grid gap-x-16 gap-y-8 pb-12 pt-7 sm:pt-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:grid-rows-[auto_1fr] lg:pb-16 lg:pt-[12vh]"
            >
                <div className="space-y-4 sm:space-y-5 lg:col-start-1 lg:row-start-1">
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                        <NumberField
                            hero
                            label="Website learners"
                            tip="Active on the website in a month."
                            step={50}
                            value={inputs.webLearners}
                            onChange={(value) => set("webLearners", Math.round(value))}
                        />
                        <NumberField
                            hero
                            label="App learners"
                            tip="Active in the app in a month. The app has no assistant."
                            step={50}
                            value={inputs.appLearners}
                            onChange={(value) => set("appLearners", Math.round(value))}
                        />
                    </div>
                    <div className="grid grid-cols-3 gap-3 sm:gap-4">
                        <NumberField
                            hero
                            label="Active days"
                            unit="/mo"
                            tip="Days a month each learner uses LINK. 4 is weekly, 30 is daily."
                            max={31}
                            value={inputs.activeDays}
                            onChange={(value) => set("activeDays", value)}
                        />
                        <NumberField
                            hero
                            label="Messages"
                            unit="/day"
                            tip="LINK Assistant messages per website learner, on each active day."
                            value={inputs.assistantMessages}
                            onChange={(value) => set("assistantMessages", value)}
                        />
                        <NumberField
                            hero
                            label="Speaking"
                            unit="/day"
                            tip="Speaking-tutor sessions per learner, on each active day. One per lesson."
                            step={0.5}
                            value={inputs.speakingSessions}
                            onChange={(value) => set("speakingSessions", value)}
                        />
                    </div>
                </div>

                <Figures ref={figuresRef} inputs={inputs} result={result} money={money} />

                <div className="lg:col-start-1 lg:row-start-2">
                    <button
                        type="button"
                        aria-expanded={advanced}
                        aria-controls="advanced"
                        onClick={() => setAdvanced((open) => !open)}
                        className={`${focusRing} inline-flex h-10 items-center gap-2 rounded-lg border border-(--b-line-strong) bg-(--b-panel) px-3.5 text-[14px] font-semibold text-(--b-text) transition-colors hover:border-white/25 hover:bg-(--b-raised)`}
                    >
                        <SlidersHorizontal className="size-4 text-(--b-soft)" aria-hidden />
                        Advanced
                        {changed > 0 ? (
                            <span
                                className="budget-mono rounded bg-(--b-mint)/15 px-1.5 text-[11px] text-(--b-mint)"
                                aria-label={`${changed} changed`}
                            >
                                {changed}
                            </span>
                        ) : null}
                        <ChevronDown
                            className={`size-4 text-(--b-soft) transition-transform duration-200 ${advanced ? "rotate-180" : ""}`}
                            aria-hidden
                        />
                    </button>
                </div>
            </section>

            {/* ------------------------------------------------ advanced */}
            <div
                id="advanced"
                ref={advancedRef}
                hidden={!advanced}
                className="scroll-mt-4 space-y-12 border-t border-(--b-line) pb-28 pt-10"
            >
                <Section id="scenario" title="Scenario">
                    <div className="flex flex-wrap items-end gap-x-8 gap-y-5">
                        <div>
                            <p className="mb-2 text-[13px] font-semibold text-(--b-soft)">Examples</p>
                            <div className="flex flex-wrap gap-1.5">
                                {PRESETS.map((preset) => {
                                    const active = SCENARIO_KEYS.every(
                                        (key) => preset.values[key] === inputs[key],
                                    );
                                    return (
                                        <button
                                            key={preset.id}
                                            type="button"
                                            title={preset.hint}
                                            aria-pressed={active}
                                            onClick={() =>
                                                setInputs((current) => ({ ...current, ...preset.values }))
                                            }
                                            className={`${focusRing} h-8 rounded-md border px-2.5 text-[13px] font-semibold transition-colors ${
                                                active
                                                    ? "border-(--b-mint)/50 bg-(--b-mint)/12 text-(--b-mint)"
                                                    : "border-(--b-line-strong) text-(--b-soft) hover:border-white/25 hover:text-(--b-text)"
                                            }`}
                                        >
                                            {preset.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="w-32">
                            <NumberField
                                label="Look-ups/day"
                                tip="Words an app learner holds for a meaning, on each active day."
                                value={inputs.lookups}
                                onChange={(value) => set("lookups", value)}
                            />
                        </div>
                        <div>
                            <div className="mb-2 flex items-center gap-1.5">
                                <span className="text-[13px] font-semibold text-(--b-soft)">Prices</span>
                                <Tip label="About prices">
                                    Google&apos;s intro prices end 31 Dec 2026. From 1 Jan, Gemini 3.8 and its
                                    voices cost twice as much.
                                </Tip>
                            </div>
                            <Segmented
                                label="Prices"
                                value={inputs.period}
                                onChange={(value) => set("period", value)}
                                options={[
                                    { value: "2027", label: "2027" },
                                    { value: "intro", label: "Dec 2026" },
                                ]}
                            />
                        </div>
                        <div>
                            <p className="mb-2 text-[13px] font-semibold text-(--b-soft)">Currency</p>
                            <Segmented
                                label="Currency"
                                value={inputs.currency}
                                onChange={(value) => set("currency", value)}
                                options={[
                                    { value: "USD", label: "US$" },
                                    { value: "SGD", label: "S$" },
                                ]}
                            />
                        </div>
                    </div>
                </Section>

                <Breakdown inputs={inputs} result={result} money={money} />

                <div className="grid gap-12 lg:grid-cols-2 lg:gap-10">
                    <Grant inputs={inputs} set={set} result={result} covered={covered} money={money} />
                    <Alerts notices={result.notices} />
                </div>

                <div className="grid gap-12 lg:grid-cols-2 lg:gap-10">
                    <OtherCosts inputs={inputs} setInputs={setInputs} />
                    <Section id="units" title="Unit costs">
                        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-(--b-line) bg-(--b-line)">
                            <Unit
                                term="Speaking session"
                                value={unit(result.units.speakingSession)}
                                tip={`${unit(result.units.speakingSessionText)} to listen and reply, ${unit(result.units.speakingSessionVoice)} for the voice.`}
                            />
                            <Unit
                                term="Assistant message"
                                value={unit(result.units.assistantMessage)}
                                tip={`Averaged over a ${formatCount(Math.max(1, Math.round(inputs.messagesPerChat)))}-message chat.`}
                            />
                            <Unit
                                term="Look-up"
                                value={unit(result.units.lookup)}
                                tip="When not cached. Cached answers are free."
                            />
                            <Unit
                                term="Learner / month"
                                value={result.learners > 0 ? money(result.perLearner) : "–"}
                                tip="Everything, divided by this month's learners."
                            />
                        </dl>
                    </Section>
                </div>

                <Section id="dates" title="Dates ahead">
                    <ol className="grid gap-px overflow-hidden rounded-xl border border-(--b-line) bg-(--b-line) sm:grid-cols-2 lg:grid-cols-3">
                        {MILESTONES.map((milestone) => (
                            <li key={milestone.date + milestone.title} className="bg-(--b-panel) px-4 py-3">
                                <p className="budget-mono text-[11px] font-semibold uppercase tracking-wide text-(--b-mint)">
                                    {milestone.date}
                                </p>
                                <p className="mt-1 flex items-start gap-1.5 text-[14px] font-semibold text-(--b-text)">
                                    <span className="min-w-0">{milestone.title}</span>
                                    <span className="mt-[3px]">
                                        <Tip label={`About ${milestone.title.toLowerCase()}`}>
                                            {milestone.body}
                                        </Tip>
                                    </span>
                                </p>
                            </li>
                        ))}
                    </ol>
                </Section>

                <Section
                    id="assumptions"
                    title="Assumptions"
                    tip="Measured against the live app on 10 Dec 2026, or estimated. Each ⓘ says which."
                >
                    <Assumptions inputs={inputs} set={set} />
                </Section>

                <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-(--b-line) pt-6 text-[12px] text-(--b-faint)">
                    <span className="budget-mono uppercase tracking-wide">Prices {PRICES_CHECKED}</span>
                    {(
                        [
                            ["Gemini", SOURCES.gemini],
                            ["Shutdowns", SOURCES.geminiDeprecations],
                            ["Tiers", SOURCES.geminiTiers],
                            ["Cloud TTS", SOURCES.cloudTts],
                            ["OpenAI", SOURCES.openai],
                            ["Vercel", SOURCES.vercel],
                            ["Vercel sin1", SOURCES.vercelSin1],
                            ["Hobby", SOURCES.vercelHobby],
                            ["Clerk", SOURCES.clerk],
                            ["Atlas", SOURCES.atlas],
                            ["EmailJS", SOURCES.emailjs],
                            ["Expo", SOURCES.expo],
                            ["Apple", SOURCES.apple],
                            ["Namecheap", SOURCES.namecheap],
                            ["FX", SOURCES.fx],
                        ] as const
                    ).map(([label, href]) => (
                        <a
                            key={href}
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className={`${focusRing} inline-flex items-center gap-0.5 rounded text-(--b-soft) hover:text-(--b-text) hover:underline`}
                        >
                            {label}
                            <ArrowUpRight className="size-3" aria-hidden />
                        </a>
                    ))}
                    <span className="inline-flex items-center gap-1.5 text-(--b-soft)">
                        Not counted
                        <Tip label="What isn't counted">
                            Google Play ({money(GOOGLE_PLAY_ONE_TIME)}, paid), GitHub (free), recording new
                            lesson audio (cents), and the unlinked legacy lessons.
                        </Tip>
                    </span>
                </footer>
            </div>

            <TotalsBar
                hidden={figuresVisible || !advanced}
                monthly={money(result.monthly)}
                yearly={money(result.yearly)}
                runway={months(result.grant.runwayMonths)}
                onJump={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            />
        </main>
    );
}

// ------------------------------------------------------------ pieces

function BarButton({
    label,
    short,
    onClick,
    children,
}: {
    label: string;
    short: string;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            title={label}
            className={`${focusRing} inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold text-(--b-soft) transition-colors hover:bg-white/[0.06] hover:text-(--b-text)`}
        >
            {children}
            <span className="hidden sm:inline" aria-live="polite">
                {short}
            </span>
        </button>
    );
}

function Section({
    id,
    title,
    tip,
    children,
    className = "",
}: {
    id: string;
    title: string;
    tip?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section aria-labelledby={`${id}-heading`} className={`min-w-0 ${className}`}>
            <div className="mb-3 flex items-center gap-1.5">
                <h2
                    id={`${id}-heading`}
                    className="budget-mono text-[12px] font-semibold uppercase tracking-[0.08em] text-(--b-soft)"
                >
                    {title}
                </h2>
                {tip ? <Tip label={`About ${title.toLowerCase()}`}>{tip}</Tip> : null}
            </div>
            {children}
        </section>
    );
}

function Eyebrow({ children, tip }: { children: ReactNode; tip?: ReactNode }) {
    return (
        <p className="flex items-center gap-1.5">
            <span className="budget-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-(--b-faint) sm:text-[12px]">
                {children}
            </span>
            {tip ? <Tip>{tip}</Tip> : null}
        </p>
    );
}

function Figures({
    ref,
    inputs,
    result,
    money,
}: {
    ref: React.Ref<HTMLDivElement>;
    inputs: BudgetInputs;
    result: Estimate;
    money: (usd: number) => string;
}) {
    const monthly = useTween(result.monthly);
    const yearly = useTween(result.yearly);
    const { grant } = result;
    // The front shows the two most pressing; the rest are under Advanced → Alerts.
    const order = ["gemini-credit", "gemini-cap", "voice-quota", "gemini-tier"];
    const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
    const allRisks = result.notices
        .filter((notice) => notice.level === "risk")
        .sort((a, b) => rank(a.id) - rank(b.id));
    const risks = allRisks.slice(0, 2);

    return (
        <div ref={ref} className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <p className="sr-only" aria-live="polite">
                {money(result.monthly)} a month, {money(result.yearly)} a year.
            </p>
            <div className="grid gap-5 sm:gap-6">
                <div>
                    <Eyebrow
                        tip={`Every recurring cost, plus a ${formatCount(inputs.contingency)}% margin. Yearly fees are spread over 12 months.`}
                    >
                        Per month
                    </Eyebrow>
                    <p
                        aria-hidden
                        className="mt-1 font-heading text-[52px] font-extrabold leading-[0.95] tracking-[-0.035em] text-(--b-mint) sm:text-[80px] xl:text-[104px]"
                    >
                        {money(monthly)}
                    </p>
                </div>
                <div>
                    <Eyebrow tip={result.oneOff > 0 ? "12 months, plus one-off costs." : "12 months."}>
                        Per year
                    </Eyebrow>
                    <p
                        aria-hidden
                        className="mt-1 font-heading text-[36px] font-bold leading-none tracking-[-0.03em] text-(--b-text) sm:text-[52px] xl:text-[60px]"
                    >
                        {money(yearly)}
                    </p>
                </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-(--b-line) pt-5 sm:mt-8">
                <div>
                    <Eyebrow
                        tip={`${money(Math.max(0, grant.remaining))} of grant left, at this monthly cost.`}
                    >
                        Grant lasts
                    </Eyebrow>
                    <p
                        className={`mt-1 font-heading text-[22px] font-bold tracking-tight sm:text-[28px] ${
                            Number.isFinite(grant.runwayMonths) && grant.runwayMonths < inputs.months
                                ? "text-(--b-amber)"
                                : "text-(--b-text)"
                        }`}
                    >
                        {grant.remaining <= 0 ? "Used up" : months(grant.runwayMonths)}
                    </p>
                </div>
                <div>
                    <Eyebrow tip="Monthly cost divided by learners.">Per learner</Eyebrow>
                    <p className="mt-1 font-heading text-[22px] font-bold tracking-tight text-(--b-text) sm:text-[28px]">
                        {result.learners > 0 ? money(result.perLearner) : "–"}
                        {result.learners > 0 ? (
                            <span className="ml-1 text-[14px] font-semibold text-(--b-faint)">/mo</span>
                        ) : null}
                    </p>
                </div>
            </div>
            {risks.length > 0 ? (
                <ul className="mt-5 space-y-1.5" aria-label="Needs action">
                    {risks.map((notice) => (
                        <li key={notice.id} className="flex items-center gap-2 text-[13px] text-(--b-soft)">
                            <TriangleAlert className="size-3.5 shrink-0 text-(--b-amber)" aria-hidden />
                            {notice.title}
                            <Tip label={`About: ${notice.title}`}>{notice.body}</Tip>
                        </li>
                    ))}
                    {allRisks.length > risks.length ? (
                        <li className="pl-5.5 text-[12px] text-(--b-faint)">
                            +{allRisks.length - risks.length} more under Advanced
                        </li>
                    ) : null}
                </ul>
            ) : null}
        </div>
    );
}

// ------------------------------------------------------------ breakdown

function Breakdown({
    inputs,
    result,
    money,
}: {
    inputs: BudgetInputs;
    result: Estimate;
    money: (usd: number) => string;
}) {
    const groups = GROUP_ORDER.map((group) => ({
        group,
        lines: result.lines.filter((line) => line.group === group),
    })).filter((entry) => entry.lines.length > 0);

    const cell = "px-2 py-2.5 text-right text-[14px] tabular-nums sm:px-4";

    return (
        <Section
            id="breakdown"
            title="Breakdown"
            tip="“Cheapest that fits” plans move up a tier when a free allowance runs out."
        >
            <div className="overflow-hidden rounded-xl border border-(--b-line) bg-(--b-panel)">
                <table className="w-full border-collapse text-left">
                    <caption className="sr-only">Costs by service, per month and per year</caption>
                    <thead>
                        <tr className="budget-mono border-b border-(--b-line) text-[11px] uppercase tracking-wide text-(--b-faint)">
                            <th scope="col" className="px-4 py-2.5 font-semibold sm:px-5">
                                Cost
                            </th>
                            <th
                                scope="col"
                                className="w-24 px-2 py-2.5 text-right font-semibold sm:w-32 sm:px-4"
                            >
                                Month
                            </th>
                            <th
                                scope="col"
                                className="w-24 py-2.5 pl-2 pr-4 text-right font-semibold sm:w-32 sm:pr-5"
                            >
                                Year
                            </th>
                        </tr>
                    </thead>
                    {groups.map(({ group, lines }) => (
                        <tbody key={group} className="border-b border-(--b-line) last:border-b-0">
                            <tr>
                                <th scope="rowgroup" className="px-4 pb-1 pt-3.5 sm:px-5">
                                    <span className="budget-mono text-[11px] font-semibold uppercase tracking-wide text-(--b-mint)">
                                        {group}
                                    </span>
                                </th>
                                <td className="budget-mono px-2 pb-1 pt-3.5 text-right text-[12px] text-(--b-faint) sm:px-4">
                                    {money(lines.reduce((sum, line) => sum + line.monthly, 0))}
                                </td>
                                <td className="budget-mono pb-1 pl-2 pr-4 pt-3.5 text-right text-[12px] text-(--b-faint) sm:pr-5">
                                    {money(lines.reduce((sum, line) => sum + line.yearly, 0))}
                                </td>
                            </tr>
                            {lines.map((line) => {
                                const share = result.yearly > 0 ? line.yearly / result.yearly : 0;
                                return (
                                    <tr
                                        key={line.id}
                                        className="align-top transition-colors hover:bg-white/[0.025]"
                                    >
                                        <th scope="row" className="px-4 py-2.5 font-normal sm:px-5">
                                            <span className="flex items-start gap-1.5 text-[14px] font-semibold text-(--b-text)">
                                                <span className="min-w-0">{line.name}</span>
                                                <span className="mt-[3px]">
                                                    <Tip label={`How ${line.name} is worked out`}>
                                                        {line.detail}
                                                    </Tip>
                                                </span>
                                            </span>
                                            {share >= 0.005 ? (
                                                <span className="mt-1.5 flex items-center gap-2" aria-hidden>
                                                    <span className="h-1 w-full max-w-40 overflow-hidden rounded-full bg-white/[0.07]">
                                                        <span
                                                            className="block h-full rounded-full bg-(--b-mint)/70 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                                                            style={{
                                                                width: `${Math.max(share * 100, 1.5)}%`,
                                                            }}
                                                        />
                                                    </span>
                                                    <span className="budget-mono w-9 shrink-0 text-[11px] text-(--b-faint)">
                                                        {Math.round(share * 100)}%
                                                    </span>
                                                </span>
                                            ) : null}
                                        </th>
                                        <td className={`${cell} text-(--b-text)`}>
                                            {line.cadence === "once" ? (
                                                <span className="text-[12px] text-(--b-faint)">once</span>
                                            ) : (
                                                money(line.monthly)
                                            )}
                                        </td>
                                        <td className={`${cell} pr-4 text-(--b-text) sm:pr-5`}>
                                            {money(line.yearly)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    ))}
                    <tfoot>
                        <tr className="border-t border-(--b-line-strong) bg-white/[0.03]">
                            <th scope="row" className="px-4 py-3 text-[14px] font-bold sm:px-5">
                                Total
                                {inputs.currency === "SGD" ? (
                                    <span className="budget-mono ml-2 text-[11px] font-normal text-(--b-faint)">
                                        S${inputs.fx} = US$1
                                    </span>
                                ) : null}
                            </th>
                            <td className={`${cell} py-3 font-bold text-(--b-mint)`}>
                                {money(result.monthly)}
                            </td>
                            <td className={`${cell} py-3 pr-4 font-bold text-(--b-text) sm:pr-5`}>
                                {money(result.yearly)}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </Section>
    );
}

// ------------------------------------------------------------ grant

function Grant({
    inputs,
    set,
    result,
    covered,
    money,
}: {
    inputs: BudgetInputs;
    set: <K extends keyof BudgetInputs>(key: K, value: BudgetInputs[K]) => void;
    result: Estimate;
    covered: number;
    money: (usd: number) => string;
}) {
    const { grant } = result;
    const fits = grant.planCost <= grant.remaining;
    const share = grant.remaining > 0 ? Math.min(1, grant.planCost / grant.remaining) : 1;

    return (
        <Section id="grant" title="Grant" tip="Young Aurora, in US$ like the bills.">
            <div className="grid grid-cols-3 gap-3">
                <NumberField
                    label="Grant"
                    prefix="$"
                    step={500}
                    value={inputs.grant}
                    onChange={(value) => set("grant", value)}
                />
                <NumberField
                    label="Spent"
                    prefix="$"
                    step={100}
                    value={inputs.spent}
                    onChange={(value) => set("spent", value)}
                />
                <NumberField
                    label="Plan"
                    unit="mo"
                    max={120}
                    value={inputs.months}
                    onChange={(value) => set("months", Math.max(1, Math.round(value)))}
                />
            </div>
            <div
                className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]"
                role="img"
                aria-label={`The next ${inputs.months} months use ${Math.round(share * 100)}% of the grant left`}
            >
                <div
                    className={`h-full rounded-full transition-[width,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        fits ? "bg-(--b-mint)" : "bg-(--b-amber)"
                    }`}
                    style={{ width: `${Math.max(share * 100, grant.planCost > 0 ? 1.5 : 0)}%` }}
                />
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-3">
                <MiniStat term={`Next ${inputs.months} mo`} value={money(grant.planCost)} />
                <MiniStat
                    term={grant.left >= 0 ? "Left after" : "Short by"}
                    value={money(Math.abs(grant.left))}
                    warn={grant.left < 0}
                />
                <MiniStat
                    term="Covers"
                    value={`${formatCount(covered)}`}
                    tip={`Most learners the grant pays for over ${inputs.months} months, used this way.`}
                />
            </dl>
        </Section>
    );
}

function MiniStat({
    term,
    value,
    tip,
    warn,
}: {
    term: string;
    value: string;
    tip?: ReactNode;
    warn?: boolean;
}) {
    return (
        <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-[12px] font-semibold text-(--b-faint)">
                {term}
                {tip ? <Tip>{tip}</Tip> : null}
            </dt>
            <dd
                className={`mt-0.5 truncate text-[17px] font-bold tabular-nums ${
                    warn ? "text-(--b-amber)" : "text-(--b-text)"
                }`}
            >
                {value}
            </dd>
        </div>
    );
}

function Unit({ term, value, tip }: { term: string; value: string; tip: string }) {
    return (
        <div className="bg-(--b-panel) px-4 py-3.5">
            <dt className="flex items-center gap-1.5 text-[12px] font-semibold text-(--b-faint)">
                {term}
                <Tip>{tip}</Tip>
            </dt>
            <dd className="mt-1 font-heading text-[22px] font-bold tracking-tight text-(--b-text)">
                {value}
            </dd>
        </div>
    );
}

// ------------------------------------------------------------ alerts

const LEVEL: Record<Notice["level"], { dot: string; label: string }> = {
    risk: { dot: "bg-(--b-red)", label: "Action" },
    watch: { dot: "bg-(--b-amber)", label: "Watch" },
    info: { dot: "bg-(--b-faint)", label: "Note" },
};

function Alerts({ notices }: { notices: Notice[] }) {
    return (
        <Section id="alerts" title="Alerts">
            {notices.length === 0 ? (
                <p className="text-[14px] text-(--b-soft)">None.</p>
            ) : (
                <ul className="divide-y divide-(--b-line) overflow-hidden rounded-xl border border-(--b-line) bg-(--b-panel)">
                    {notices.map((notice) => {
                        const level = LEVEL[notice.level];
                        return (
                            <li key={notice.id} className="flex items-start gap-3 px-4 py-2.5">
                                <span
                                    className={`mt-[7px] size-2 shrink-0 rounded-full ${level.dot}`}
                                    aria-hidden
                                />
                                <span className="sr-only">{level.label}:</span>
                                <span className="min-w-0 flex-1 text-[14px] font-semibold text-(--b-text)">
                                    {notice.title}
                                </span>
                                <span className="mt-[3px]">
                                    <Tip label={`About: ${notice.title}`}>{notice.body}</Tip>
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Section>
    );
}

// ------------------------------------------------------------ other costs

const CADENCE_OPTIONS: { value: Cadence; label: string }[] = [
    { value: "month", label: "/ month" },
    { value: "year", label: "/ year" },
    { value: "once", label: "once" },
];

const inputBox =
    "h-10 rounded-lg border border-(--b-line-strong) bg-(--b-panel) text-[14px] text-(--b-text) caret-(--b-mint) outline-none transition-colors placeholder:text-(--b-faint) hover:border-white/25 focus:border-(--b-mint) focus:ring-2 focus:ring-(--b-mint)/20";

function OtherCosts({
    inputs,
    setInputs,
}: {
    inputs: BudgetInputs;
    setInputs: React.Dispatch<React.SetStateAction<BudgetInputs>>;
}) {
    const update = (id: string, change: Partial<OtherCost>) =>
        setInputs((current) => ({
            ...current,
            others: current.others.map((other) => (other.id === id ? { ...other, ...change } : other)),
        }));
    const remove = (id: string) =>
        setInputs((current) => ({ ...current, others: current.others.filter((other) => other.id !== id) }));
    const add = () =>
        setInputs((current) => ({
            ...current,
            others: [
                ...current.others,
                {
                    id: `${Date.now().toString(36)}${current.others.length}`,
                    name: "",
                    amount: 0,
                    every: "month",
                },
            ],
        }));

    return (
        <Section id="others" title="Other costs" tip="Printing, food, transport, hardware. In US$.">
            {inputs.others.length > 0 ? (
                <ul className="mb-3 space-y-2">
                    {inputs.others.map((other, index) => (
                        <li
                            key={other.id}
                            className="grid grid-cols-[minmax(0,1fr)_6.5rem_5.5rem_2.5rem] items-center gap-2"
                        >
                            <input
                                aria-label={`Cost ${index + 1}: what it is`}
                                placeholder="What"
                                value={other.name}
                                maxLength={80}
                                onChange={(event) => update(other.id, { name: event.target.value })}
                                className={`${inputBox} min-w-0 px-3`}
                            />
                            <div
                                className={`${inputBox} flex items-center focus-within:border-(--b-mint) focus-within:ring-2 focus-within:ring-(--b-mint)/20`}
                            >
                                <span className="pl-2.5 text-(--b-faint)">$</span>
                                <input
                                    aria-label={`Cost ${index + 1}: amount in US dollars`}
                                    inputMode="decimal"
                                    value={other.amount === 0 ? "" : String(other.amount)}
                                    placeholder="0"
                                    onChange={(event) => {
                                        const value = Number(event.target.value.replace(/[,\s]/g, ""));
                                        if (event.target.value === "" || Number.isFinite(value)) {
                                            update(other.id, { amount: Math.max(0, value || 0) });
                                        }
                                    }}
                                    className="h-full w-full min-w-0 bg-transparent pl-1 pr-2.5 tabular-nums outline-none placeholder:text-(--b-faint)"
                                />
                            </div>
                            <select
                                aria-label={`Cost ${index + 1}: how often`}
                                value={other.every}
                                onChange={(event) =>
                                    update(other.id, { every: event.target.value as Cadence })
                                }
                                className={`${inputBox} px-2`}
                            >
                                {CADENCE_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value} className="bg-[#1b1e1d]">
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={() => remove(other.id)}
                                aria-label={`Remove ${other.name || `cost ${index + 1}`}`}
                                className={`${focusRing} grid size-10 place-items-center rounded-lg text-(--b-faint) transition-colors hover:bg-white/[0.06] hover:text-(--b-text)`}
                            >
                                <X className="size-4" aria-hidden />
                            </button>
                        </li>
                    ))}
                </ul>
            ) : null}
            <button
                type="button"
                onClick={add}
                className={`${focusRing} inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-(--b-line-strong) px-3 text-[13px] font-semibold text-(--b-soft) transition-colors hover:border-(--b-mint)/60 hover:text-(--b-text)`}
            >
                <Plus className="size-4" aria-hidden />
                Add cost
            </button>
        </Section>
    );
}

// ------------------------------------------------------------ totals bar

function TotalsBar({
    hidden,
    monthly,
    yearly,
    runway,
    onJump,
}: {
    hidden: boolean;
    monthly: string;
    yearly: string;
    runway: string;
    onJump: () => void;
}) {
    return (
        <div
            aria-hidden={hidden}
            className={`fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                hidden ? "pointer-events-none translate-y-full opacity-0" : "translate-y-0 opacity-100"
            }`}
        >
            <button
                type="button"
                onClick={onJump}
                tabIndex={hidden ? -1 : 0}
                className={`${focusRing} mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-x-5 gap-y-1 rounded-xl border border-(--b-line-strong) bg-(--b-raised)/95 px-4 py-2.5 text-left shadow-[0_12px_32px_-8px_rgb(0_0_0/0.8)] backdrop-blur`}
            >
                <span className="text-[15px] font-bold tabular-nums">
                    <span className="text-(--b-mint)">{monthly}</span>
                    <span className="text-[12px] font-semibold text-(--b-faint)"> /mo</span>
                    <span className="mx-2 text-(--b-faint)">·</span>
                    {yearly}
                    <span className="text-[12px] font-semibold text-(--b-faint)"> /yr</span>
                </span>
                <span className="budget-mono text-[11px] uppercase tracking-wide text-(--b-soft)">
                    Grant: {runway}
                </span>
            </button>
        </div>
    );
}
