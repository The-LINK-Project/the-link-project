"use client";

import { useAuth } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

import { useProgressReady } from "@/lib/progress/store";
import { useProgressSync } from "@/lib/progress/sync";

/**
 * Loads the signed-in learner's progress before anything that reads it is
 * drawn, and keeps it synced with the server. A lesson must not build its run
 * before knowing whether there was one to continue.
 *
 * `userId` is the account the server drew the page for. Clerk's script takes a
 * while to arrive and report who is signed in, and progress lives in this
 * browser, so the page starts on the server's word instead of waiting. Once
 * Clerk has loaded its word wins: it is what sees a sign-out or a change of
 * account in this tab, and a change unloads one account's progress and loads
 * the other's (useProgressReady).
 */
export function ProgressGate({ userId: serverUserId, children }: { userId: string; children: ReactNode }) {
    const { isLoaded, userId: clerkUserId } = useAuth();
    const ready = useProgressReady(isLoaded ? clerkUserId : serverUserId);
    useProgressSync(ready);

    if (!ready) {
        return (
            <div className="flex min-h-[40vh] items-center justify-center">
                <Loader2 className="size-8 animate-spin text-lesson-muted" />
            </div>
        );
    }
    return <>{children}</>;
}
