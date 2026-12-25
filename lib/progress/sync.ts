"use client";

/**
 * Copies finished lessons to the server and back.
 *
 * The browser is where learning is recorded, and lessons work without the
 * server. The server copy exists so a learner on another device, the mobile app
 * included, or with a cleared browser, does not find every lesson marked new. So
 * this runs in the background, never blocks a page, and says nothing when it
 * fails. The next finished lesson, or the next visit, tries again.
 */

import { useEffect } from "react";

import { getLearnerProgress, saveLearnerProgress } from "@/lib/actions/learnerProgress.actions";

import { readProgress } from "./model";
import {
    acceptSavedProgress,
    getProgressData,
    mergeRemoteProgress,
    progressOwner,
    setProgressListener,
} from "./store";

let inFlight: Promise<void> | null = null;
let again = false;

async function syncOnce(): Promise<void> {
    // A shared phone or computer can change hands mid-sync. What the server sent
    // belongs to whoever was signed in when it was asked for, and must not be
    // folded into the next person's progress. The server is told whose
    // progress this is as well: a page loads it on the server's word before
    // Clerk's script has said who is signed in (ProgressGate), and the session
    // may have changed hands since the page was drawn.
    const owner = progressOwner();
    // Nobody's progress is loaded (signed out): there is nothing to copy.
    if (owner === null) return;
    const remote = readProgress(await getLearnerProgress(owner));
    if (progressOwner() !== owner) return;
    const browserKnowsMore = mergeRemoteProgress(remote);
    if (!browserKnowsMore) return;
    const sent = getProgressData().progress;
    const saved = await saveLearnerProgress(sent, owner);
    if (progressOwner() !== owner) return;
    acceptSavedProgress(sent, readProgress(saved));
}

/** Safe to call at any time: calls made during a sync are folded into one more. */
export function syncProgress(): Promise<void> {
    if (inFlight) {
        again = true;
        return inFlight;
    }
    inFlight = syncOnce()
        .catch(() => undefined)
        .finally(() => {
            inFlight = null;
            if (again) {
                again = false;
                void syncProgress();
            }
        });
    return inFlight;
}

/**
 * Syncs once progress is loaded, after every finished lesson or talk, and when
 * the learner comes back to the tab: a page left open since this morning would
 * otherwise not show the lesson done on the phone at lunch.
 */
export function useProgressSync(ready: boolean) {
    useEffect(() => {
        if (!ready) return;
        const onVisible = () => {
            if (document.visibilityState === "visible") void syncProgress();
        };
        setProgressListener(() => void syncProgress());
        document.addEventListener("visibilitychange", onVisible);
        void syncProgress();
        return () => {
            setProgressListener(null);
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, [ready]);
}
