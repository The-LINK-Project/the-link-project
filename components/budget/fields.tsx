"use client";

import * as Popover from "@radix-ui/react-popover";
import { Info } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/** The focus ring every control on the planner shares. */
export const focusRing =
    "outline-none focus-visible:ring-2 focus-visible:ring-(--b-mint) focus-visible:ring-offset-2 focus-visible:ring-offset-(--b-bg)";

const fieldBox =
    "flex items-center rounded-lg border border-(--b-line-strong) bg-(--b-panel) transition-colors hover:border-white/25 focus-within:border-(--b-mint) focus-within:ring-2 focus-within:ring-(--b-mint)/20";

/**
 * A small ⓘ that explains what's next to it. Opens on hover with a mouse, on
 * focus from the keyboard, and on a tap on a phone, where there is no hover.
 */
export function Tip({ children, label = "More about this" }: { children: ReactNode; label?: string }) {
    const [open, setOpen] = useState(false);
    const pinned = useRef(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const button = useRef<HTMLButtonElement>(null);

    const later = (next: boolean, delay: number) => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setOpen(next), delay);
    };
    const hover = (next: boolean) => (event: React.PointerEvent) => {
        if (event.pointerType !== "mouse" || pinned.current) return;
        later(next, next ? 80 : 120);
    };
    useEffect(() => () => clearTimeout(timer.current), []);

    return (
        <Popover.Root
            open={open}
            onOpenChange={(next) => {
                if (!next) pinned.current = false;
                setOpen(next);
            }}
        >
            <Popover.Anchor asChild>
                <button
                    ref={button}
                    type="button"
                    aria-label={label}
                    aria-expanded={open}
                    onPointerEnter={hover(true)}
                    onPointerLeave={hover(false)}
                    onFocus={(event) => {
                        if (event.currentTarget.matches(":focus-visible")) later(true, 0);
                    }}
                    onBlur={() => {
                        if (!pinned.current) later(false, 0);
                    }}
                    onClick={() => {
                        clearTimeout(timer.current);
                        const next = !(open && pinned.current);
                        pinned.current = next;
                        setOpen(next);
                    }}
                    className={`${focusRing} relative inline-grid size-4 shrink-0 place-items-center rounded-full text-(--b-faint) transition-colors hover:text-(--b-text) after:absolute after:-inset-2.5 after:content-[''] ${
                        open ? "text-(--b-text)" : ""
                    }`}
                >
                    <Info className="size-3.5" strokeWidth={2.25} aria-hidden />
                </button>
            </Popover.Anchor>
            <Popover.Portal>
                <Popover.Content
                    data-budget-tip
                    role="tooltip"
                    side="top"
                    align="center"
                    sideOffset={8}
                    collisionPadding={12}
                    onOpenAutoFocus={(event) => event.preventDefault()}
                    onCloseAutoFocus={(event) => event.preventDefault()}
                    onInteractOutside={(event) => {
                        if (button.current?.contains(event.target as Node)) event.preventDefault();
                    }}
                    onPointerEnter={hover(true)}
                    onPointerLeave={hover(false)}
                    className="z-50 max-w-[min(17rem,calc(100vw-24px))] rounded-lg border border-(--b-line-strong) bg-(--b-raised) px-3 py-2 font-body text-[13px] leading-snug text-(--b-text) shadow-[0_12px_32px_-8px_rgb(0_0_0/0.7)] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
                >
                    {children}
                    <Popover.Arrow className="fill-(--b-raised)" width={10} height={5} />
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

/** A label, its tip and an optional action (a Reset link) on one line. */
function LabelRow({
    id,
    label,
    tip,
    action,
}: {
    id: string;
    label: ReactNode;
    tip?: ReactNode;
    action?: ReactNode;
}) {
    return (
        <div className="flex min-w-0 items-center gap-1.5">
            <label htmlFor={id} className="truncate text-[13px] font-semibold leading-snug text-(--b-soft)">
                {label}
            </label>
            {tip ? (
                <Tip label={`About ${typeof label === "string" ? label.toLowerCase() : "this"}`}>{tip}</Tip>
            ) : null}
            {action}
        </div>
    );
}

function formatted(value: number): string {
    return value.toLocaleString("en-US", { maximumFractionDigits: 4 });
}

/**
 * A number the planner reads. Shows thousands separators until it's focused,
 * then the bare number, and only hands back a value once it parses.
 */
export function NumberField({
    label,
    value,
    onChange,
    unit,
    prefix,
    tip,
    step = 1,
    max,
    hero = false,
    action,
}: {
    label: ReactNode;
    action?: ReactNode;
    value: number;
    onChange: (value: number) => void;
    unit?: string;
    prefix?: string;
    tip?: ReactNode;
    step?: number;
    max?: number;
    hero?: boolean;
}) {
    const id = useId();
    const [focused, setFocused] = useState(false);
    const [text, setText] = useState(String(value));
    const last = useRef(value);

    // A preset or a reset changes the value from outside while not focused.
    useEffect(() => {
        if (value !== last.current) {
            last.current = value;
            setText(String(value));
        }
    }, [value]);

    const commit = (raw: string) => {
        setText(raw);
        const parsed = Number(raw.replace(/[,\s]/g, ""));
        if (raw.trim() === "" || !Number.isFinite(parsed)) return;
        const clamped = Math.max(0, max === undefined ? parsed : Math.min(max, parsed));
        last.current = clamped;
        onChange(clamped);
    };

    const nudge = (direction: 1 | -1) => {
        const next = Math.max(0, Math.round((value + direction * step) * 1e6) / 1e6);
        commit(String(max === undefined ? next : Math.min(max, next)));
    };

    return (
        <div className="min-w-0">
            <LabelRow id={id} label={label} tip={tip} action={action} />
            <div className={`${fieldBox} mt-2 ${hero ? "h-14 sm:h-16" : "h-10"}`}>
                {prefix ? (
                    <span className={`pl-3 text-(--b-faint) ${hero ? "text-xl" : "text-[14px]"}`}>
                        {prefix}
                    </span>
                ) : null}
                <input
                    id={id}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={focused ? text : formatted(value)}
                    onFocus={(event) => {
                        setFocused(true);
                        setText(String(value));
                        requestAnimationFrame(() => event.target.select());
                    }}
                    onBlur={() => {
                        setFocused(false);
                        setText(String(value));
                    }}
                    onChange={(event) => commit(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                            event.preventDefault();
                            nudge(event.key === "ArrowUp" ? 1 : -1);
                        }
                    }}
                    className={`h-full w-full min-w-0 bg-transparent pr-3 text-(--b-text) caret-(--b-mint) outline-none ${
                        prefix ? "pl-1" : hero ? "pl-3 sm:pl-4" : "pl-3"
                    } ${
                        hero
                            ? "font-heading text-2xl font-bold tracking-tight sm:text-[28px]"
                            : "font-body text-[15px] tabular-nums"
                    }`}
                />
                {unit ? (
                    <span className="budget-mono shrink-0 pr-3 text-[12px] text-(--b-faint)">{unit}</span>
                ) : null}
            </div>
        </div>
    );
}

/** A choice between a few options, all visible at once. */
export function Segmented<T extends string>({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
}) {
    return (
        <div
            role="radiogroup"
            aria-label={label}
            className="inline-flex rounded-lg border border-(--b-line) bg-(--b-panel) p-0.5"
        >
            {options.map((option) => {
                const active = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange(option.value)}
                        className={`${focusRing} rounded-md px-3 py-1.5 text-[13px] font-semibold transition-colors duration-200 ${
                            active ? "bg-white/12 text-(--b-text)" : "text-(--b-soft) hover:text-(--b-text)"
                        }`}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

export function SelectField<T extends string>({
    label,
    value,
    options,
    onChange,
    tip,
    action,
}: {
    label: ReactNode;
    action?: ReactNode;
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
    tip?: ReactNode;
}) {
    const id = useId();
    return (
        <div className="min-w-0">
            <LabelRow id={id} label={label} tip={tip} action={action} />
            <div className={`${fieldBox} relative mt-2 h-10`}>
                <select
                    id={id}
                    value={value}
                    onChange={(event) => onChange(event.target.value as T)}
                    className="h-full w-full appearance-none bg-transparent pl-3 pr-9 font-body text-[14px] text-(--b-text) outline-none"
                >
                    {options.map((option) => (
                        <option key={option.value} value={option.value} className="bg-[#1b1e1d]">
                            {option.label}
                        </option>
                    ))}
                </select>
                <svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    className="pointer-events-none absolute right-3 size-4 text-(--b-faint)"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="m4 6 4 4 4-4" />
                </svg>
            </div>
        </div>
    );
}

export function CheckField({
    label,
    checked,
    onChange,
    tip,
}: {
    label: ReactNode;
    checked: boolean;
    onChange: (checked: boolean) => void;
    tip?: ReactNode;
}) {
    const id = useId();
    return (
        <div className="flex h-10 items-center gap-2.5 self-end">
            <input
                id={id}
                type="checkbox"
                checked={checked}
                onChange={(event) => onChange(event.target.checked)}
                className={`${focusRing} size-4 shrink-0 cursor-pointer rounded accent-(--b-mint)`}
            />
            <label htmlFor={id} className="cursor-pointer text-[14px] font-semibold text-(--b-text)">
                {label}
            </label>
            {tip ? <Tip>{tip}</Tip> : null}
        </div>
    );
}
