"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type LightboxPhoto = { id: string; src: string; width: number; height: number; alt: string };

const OPEN_MS = 520;
const CLOSE_MS = 420;
const EASE_OPEN = "cubic-bezier(.22, .8, .2, 1)";
const EASE_CLOSE = "cubic-bezier(.45, .05, .2, 1)";
// The big photo: as wide as the screen allows, up to 1600px
const BIG_SIZES = "(min-width: 1700px) 1600px, 94vw";
const HASH = "#photo-";

const bigProps = (p: LightboxPhoto) =>
    getImageProps({ src: p.src, width: p.width, height: p.height, alt: p.alt, sizes: BIG_SIZES, quality: 80 }).props;

const preloaded = new Set<string>();
/** Fetch and decode the big photo as soon as a tile shows interest, so it is sharp when it lands. */
function preload(p: LightboxPhoto | undefined) {
    if (!p || preloaded.has(p.id)) return;
    preloaded.add(p.id);
    const props = bigProps(p);
    const img = new window.Image();
    if (props.sizes) img.sizes = props.sizes;
    if (props.srcSet) img.srcset = props.srcSet;
    img.src = props.src;
    img.decode().catch(() => {});
}

/**
 * The outreach wall's big view. The tiles are drawn on the server (page.tsx);
 * this listens for a press on one and flies its photo out of the tile into a
 * large view, then back into the tile on close, like a card opening. Only
 * transform and opacity animate, so nothing repaints mid-flight, and the
 * tile's small image rides along underneath until the big one has loaded.
 *
 * Prev and next (buttons, arrow keys, a swipe), Escape, a press outside the
 * photo, or the browser's back button close it. Each open photo has its own
 * address (#photo-<id>), so a link to one opens it.
 */
export function OutreachLightbox({
    photos,
    labels,
}: {
    photos: LightboxPhoto[];
    labels: { close: string; previous: string; next: string };
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [index, setIndex] = useState(-1);
    const [lowSrc, setLowSrc] = useState<string | null>(null);
    const [bigLoaded, setBigLoaded] = useState(false);

    useEffect(() => {
        const dlg = dialog.current!;
        const html = document.documentElement;
        const wall = document.querySelector<HTMLElement>("[data-outreach-wall]");
        const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
        const part = (sel: string) => dlg.querySelector<HTMLElement>(sel)!;
        const tileAt = (i: number) => wall?.querySelector<HTMLElement>(`[data-photo="${i}"]`) ?? null;
        const indexOfHash = () =>
            location.hash.startsWith(HASH) ? photos.findIndex((p) => HASH + p.id === location.hash) : -1;

        let current = -1;
        let phase: "closed" | "opening" | "open" | "closing" = "closed";
        let anims: Animation[] = [];
        let away: HTMLElement | null = null;

        const stopAll = () => {
            anims.forEach((a) => a.cancel());
            anims = [];
        };
        const setAway = (tile: HTMLElement | null) => {
            away?.classList.remove("is-away");
            away = tile;
            tile?.classList.add("is-away");
        };
        const show = (i: number, low: string | null) => {
            current = i;
            flushSync(() => {
                setIndex(i);
                setLowSrc(low);
                setBigLoaded(false);
            });
            preload(photos[i - 1]);
            preload(photos[i + 1]);
        };

        /** The transform that puts the big photo exactly over a tile. */
        const toTile = (tile: HTMLElement) => {
            const frame = tile.querySelector<HTMLElement>(".og-frame") ?? tile;
            const from = frame.getBoundingClientRect();
            const fig = part(".og-lb-figure");
            const to = fig.getBoundingClientRect();
            const s = from.width / to.width;
            const dx = from.left + from.width / 2 - (to.left + to.width / 2);
            const dy = from.top + from.height / 2 - (to.top + to.height / 2);
            return { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${s.toFixed(4)})`, radius: `${(12 / s).toFixed(1)}px` };
        };

        const fadeChrome = (on: boolean, delay = 0) =>
            [".og-lb-backdrop", ".og-lb-controls"].map((sel, k) =>
                part(sel).animate(on ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], {
                    duration: on ? (k ? 300 : 380) : k ? 140 : CLOSE_MS,
                    delay: on && k ? delay : 0,
                    easing: "ease-out",
                    fill: on ? "backwards" : "forwards",
                }),
            );

        const open = (i: number, tile: HTMLElement | null) => {
            if (phase === "closing") {
                stopAll();
                setAway(null);
            }
            const tileImg = tile?.querySelector("img");
            show(i, tileImg?.complete ? tileImg.currentSrc : null);
            if (!dlg.open) {
                html.classList.add("og-lock");
                dlg.showModal();
            }
            part(".og-lb-close").focus({ preventScroll: true });
            if (reduced()) {
                phase = "open";
                return;
            }
            phase = "opening";
            const fig = part(".og-lb-figure");
            if (tile) {
                // the tile's own hover zoom rides along and settles
                const zoomed = parseFloat(getComputedStyle(tileImg ?? tile).scale) || 1;
                const { transform, radius } = toTile(tile);
                setAway(tile);
                anims = [
                    fig.animate([{ transform, borderRadius: radius }, { transform: "none", borderRadius: "16px" }], {
                        duration: OPEN_MS,
                        easing: EASE_OPEN,
                    }),
                    part(".og-lb-zoom").animate([{ transform: `scale(${zoomed})` }, { transform: "none" }], {
                        duration: OPEN_MS,
                        easing: EASE_OPEN,
                    }),
                    ...fadeChrome(true, 220),
                ];
            } else {
                anims = [
                    fig.animate([{ opacity: 0, transform: "translateY(16px) scale(.97)" }, { opacity: 1, transform: "none" }], {
                        duration: 420,
                        easing: EASE_OPEN,
                    }),
                    ...fadeChrome(true, 120),
                ];
            }
            Promise.all(anims.map((a) => a.finished))
                .then(() => {
                    if (phase !== "opening") return;
                    phase = "open";
                    anims = [];
                })
                .catch(() => {});
        };

        const close = () => {
            if (!dlg.open || phase === "closing") return;
            const midFlight = phase === "opening" && anims.length > 0;
            phase = "closing";
            if (reduced()) {
                dlg.close();
                return;
            }
            if (midFlight) {
                // closed while still opening: turn the same flight around
                anims.forEach((a) => a.reverse());
            } else {
                stopAll();
                const tile = tileAt(current);
                if (tile) {
                    // the photo may have been changed to one scrolled out of sight
                    const r = tile.getBoundingClientRect();
                    if (r.top < 0 || r.bottom > innerHeight) {
                        window.scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: "instant" });
                    }
                    setAway(tile);
                    const { transform, radius } = toTile(tile);
                    anims = [
                        part(".og-lb-figure").animate(
                            [{ transform: "none", borderRadius: "16px" }, { transform, borderRadius: radius }],
                            { duration: CLOSE_MS, easing: EASE_CLOSE, fill: "forwards" },
                        ),
                        ...fadeChrome(false),
                    ];
                } else {
                    anims = [dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" })];
                }
            }
            Promise.all(anims.map((a) => a.finished))
                .then(() => {
                    if (phase === "closing") dlg.close();
                })
                .catch(() => {});
        };

        /** The visitor wants out: step back over the history entry the photo added. */
        const requestClose = () => {
            if (!dlg.open) return;
            if (history.state?.ogPhoto && indexOfHash() >= 0) history.back();
            else {
                if (indexOfHash() >= 0) history.replaceState(history.state, "", location.pathname + location.search);
                close();
            }
        };

        const step = (by: number) => {
            if (phase === "closed" || phase === "closing") return;
            const i = current + by;
            if (i < 0 || i >= photos.length) return;
            stopAll();
            phase = "open";
            const tile = tileAt(i);
            const img = tile?.querySelector("img");
            show(i, img?.complete ? img.currentSrc : null);
            setAway(tileAt(i));
            history.replaceState(history.state, "", HASH + photos[i].id);
            if (!reduced()) {
                anims = [
                    part(".og-lb-figure").animate(
                        [{ opacity: 0, transform: `translateX(${by * 36}px) scale(.97)` }, { opacity: 1, transform: "none" }],
                        { duration: 360, easing: EASE_OPEN },
                    ),
                ];
            }
        };

        const onWallClick = (e: MouseEvent) => {
            const tile = (e.target as HTMLElement).closest<HTMLElement>("[data-photo]");
            if (!tile) return;
            e.preventDefault();
            const i = Number(tile.dataset.photo);
            history.pushState({ ...history.state, ogPhoto: true }, "", HASH + photos[i].id);
            open(i, tile);
        };
        const onWallHover = (e: PointerEvent) => {
            const tile = (e.target as HTMLElement).closest<HTMLElement>("[data-photo]");
            if (tile) preload(photos[Number(tile.dataset.photo)]);
        };
        const onPopState = () => {
            const i = indexOfHash();
            if (i >= 0) {
                if (!dlg.open) open(i, tileAt(i));
                else if (i !== current) step(i - current);
            } else if (dlg.open) close();
        };
        const onDialogClick = (e: MouseEvent) => {
            const t = e.target as HTMLElement;
            if (t.closest("[data-step]")) step(Number(t.closest<HTMLElement>("[data-step]")!.dataset.step));
            else if (t.closest("[data-close]") || !t.closest(".og-lb-figure, .og-lb-controls")) requestClose();
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight") step(1);
            else if (e.key === "ArrowLeft") step(-1);
        };
        const onCancel = (e: Event) => {
            // Escape: close with the flight rather than the browser's instant close
            e.preventDefault();
            requestClose();
        };
        const onClosed = () => {
            phase = "closed";
            stopAll();
            html.classList.remove("og-lock");
            const tile = tileAt(current);
            setAway(null);
            tile?.focus({ preventScroll: true });
            current = -1;
            setIndex(-1);
        };

        // A swipe changes photo; the photo follows the finger until let go
        let swipe: { id: number; x: number; y: number } | null = null;
        const fig = () => part(".og-lb-figure");
        const onDown = (e: PointerEvent) => {
            if (e.pointerType === "mouse" || !(e.target as HTMLElement).closest(".og-lb-figure")) return;
            swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
        };
        const onMove = (e: PointerEvent) => {
            if (!swipe || e.pointerId !== swipe.id) return;
            const dx = e.clientX - swipe.x;
            if (Math.abs(dx) > Math.abs(e.clientY - swipe.y)) fig().style.translate = `${dx * 0.6}px 0`;
        };
        const onUp = (e: PointerEvent) => {
            if (!swipe || e.pointerId !== swipe.id) return;
            const dx = e.clientX - swipe.x;
            const dy = e.clientY - swipe.y;
            swipe = null;
            fig().style.translate = "";
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
        };

        // The big photo leans toward the cursor as it zooms
        const onPointerMove = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            const f = (e.target as HTMLElement).closest<HTMLElement>(".og-lb-figure");
            if (!f) return;
            const r = f.getBoundingClientRect();
            f.style.setProperty("--ox", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
            f.style.setProperty("--oy", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
        };

        wall?.addEventListener("click", onWallClick);
        wall?.addEventListener("pointerover", onWallHover);
        window.addEventListener("popstate", onPopState);
        dlg.addEventListener("click", onDialogClick);
        dlg.addEventListener("keydown", onKey);
        dlg.addEventListener("cancel", onCancel);
        dlg.addEventListener("close", onClosed);
        dlg.addEventListener("pointerdown", onDown);
        dlg.addEventListener("pointermove", onMove);
        dlg.addEventListener("pointerup", onUp);
        dlg.addEventListener("pointercancel", onUp);
        dlg.addEventListener("pointermove", onPointerMove);

        // Opened from a link to one photo
        const linked = indexOfHash();
        if (linked >= 0) open(linked, null);

        return () => {
            wall?.removeEventListener("click", onWallClick);
            wall?.removeEventListener("pointerover", onWallHover);
            window.removeEventListener("popstate", onPopState);
            dlg.removeEventListener("click", onDialogClick);
            dlg.removeEventListener("keydown", onKey);
            dlg.removeEventListener("cancel", onCancel);
            dlg.removeEventListener("close", onClosed);
            dlg.removeEventListener("pointerdown", onDown);
            dlg.removeEventListener("pointermove", onMove);
            dlg.removeEventListener("pointerup", onUp);
            dlg.removeEventListener("pointercancel", onUp);
            dlg.removeEventListener("pointermove", onPointerMove);
            stopAll();
            html.classList.remove("og-lock");
        };
    }, [photos]);

    const photo = index >= 0 ? photos[index] : null;
    const big = photo ? bigProps(photo) : null;

    return (
        <dialog ref={dialog} className="og-lightbox" aria-label={photo?.alt}>
            <div className="og-lb-backdrop" aria-hidden />
            {photo && big && (
                <>
                    <div className="og-lb-stage">
                        <figure
                            className="og-lb-figure"
                            style={{ "--shape": photo.width / photo.height } as CSSProperties}
                        >
                            <div className="og-lb-zoom">
                                {lowSrc && <img className="og-lb-low" src={lowSrc} alt="" aria-hidden />}
                                <img
                                    key={photo.id}
                                    {...big}
                                    className="og-lb-big"
                                    data-loaded={bigLoaded || undefined}
                                    decoding="async"
                                    onLoad={() => setBigLoaded(true)}
                                    ref={(img) => {
                                        if (img?.complete && img.naturalWidth) setBigLoaded(true);
                                    }}
                                />
                            </div>
                        </figure>
                    </div>
                    <div className="og-lb-controls">
                        <button type="button" className="og-lb-btn og-lb-close" data-close aria-label={labels.close}>
                            <X aria-hidden />
                        </button>
                        <button
                            type="button"
                            className="og-lb-btn og-lb-prev"
                            data-step={-1}
                            aria-label={labels.previous}
                            disabled={index === 0}
                        >
                            <ChevronLeft aria-hidden />
                        </button>
                        <p className="og-lb-count" aria-live="polite">
                            {index + 1} / {photos.length}
                        </p>
                        <button
                            type="button"
                            className="og-lb-btn og-lb-next"
                            data-step={1}
                            aria-label={labels.next}
                            disabled={index === photos.length - 1}
                        >
                            <ChevronRight aria-hidden />
                        </button>
                    </div>
                </>
            )}
        </dialog>
    );
}
