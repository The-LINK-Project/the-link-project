"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A short list that opens under its button: the header's language list and
 * its phone menu. Written by hand rather than with Radix's DropdownMenu,
 * which (with the positioning and scroll-lock libraries it brings) added about
 * 29 KB of script to every page for two short lists.
 *
 * The list opens below the button, lined up with its right edge, as both sit
 * at the header's right. A choice, Escape, or a press anywhere else closes it,
 * and Escape hands focus back to the button. The up and down arrows move
 * between the entries.
 */
export function HeaderMenu({
    label,
    buttonClassName,
    panelClassName,
    button,
    children,
}: {
    /** Read out for the button when what it shows isn't enough (an icon). */
    label?: string;
    buttonClassName?: string;
    panelClassName?: string;
    /** What the button shows, given whether the list is open. */
    button: (open: boolean) => ReactNode;
    /** The entries, given a function that closes the list. */
    children: (close: () => void) => ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const panelId = useId();

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    const entries = () =>
        Array.from(root.current?.querySelectorAll<HTMLElement>("[data-menu-entry]") ?? []);

    // Tabbing on past the list closes it, as clicking elsewhere does. A press
    // inside doesn't count: Safari doesn't focus what is clicked, so focus
    // seems to leave for nowhere on the way to choosing an entry.
    const pressing = useRef(false);
    const onBlur = (event: FocusEvent) => {
        if (pressing.current) return;
        if (!root.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape" && open) {
            setOpen(false);
            trigger.current?.focus();
            return;
        }
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        if (!open) {
            setOpen(true);
            // The list is drawn on the next frame
            requestAnimationFrame(() => entries()[0]?.focus());
            return;
        }
        const all = entries();
        const at = all.indexOf(document.activeElement as HTMLElement);
        const step = event.key === "ArrowDown" ? 1 : -1;
        all[(at + step + all.length) % all.length]?.focus();
    };

    return (
        <div
            ref={root}
            className="relative"
            onKeyDown={onKeyDown}
            onBlur={onBlur}
            onPointerDown={() => {
                pressing.current = true;
                window.addEventListener("pointerup", () => (pressing.current = false), { once: true });
            }}
        >
            <button
                ref={trigger}
                type="button"
                aria-label={label}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((was) => !was)}
                className={buttonClassName}
            >
                {button(open)}
            </button>
            {open && (
                <div
                    id={panelId}
                    className={cn(
                        "absolute right-0 top-full z-50 mt-1 flex flex-col overflow-hidden rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95 slide-in-from-top-2",
                        panelClassName,
                    )}
                >
                    {children(() => setOpen(false))}
                </div>
            )}
        </div>
    );
}

/** One entry's look: matches the old dropdown's items. */
export const headerMenuEntry =
    "flex w-full cursor-pointer items-center rounded-sm px-2 py-1.5 text-left text-sm outline-none select-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground";
