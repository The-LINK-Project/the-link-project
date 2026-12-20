import mongoose from "mongoose";

import { OLD_PROGRESS_COLLECTION } from "@/lib/database/models/learnerProgress.model";

import { mergeProgress, readProgress, sameProgress } from "./model";
import { isDeletedAnywhere, mergeIntoSavedProgress, readSavedProgress } from "./saved";

export type MergeReport = {
    /** Learners with progress in the old collection. */
    learners: number;
    /** Had something the shared copy did not: merged, or would be. */
    merged: number;
    /** Finished lessons the shared copy gains, across everyone. */
    lessonsAdded: number;
    /** The shared copy already has everything, so nothing to write. */
    upToDate: number;
    /** Their account is deleted, so their progress must not come back. */
    deletedAccounts: number;
    /** Not recorded as deleted, but Clerk does not know them: left behind too. */
    unknownAccounts: number;
    /** Lessons whose old record is malformed, and is left behind. */
    unreadableLessons: number;
};

/**
 * Folds the progress this site kept in its own database into the copy shared
 * with the mobile app. The old documents are only read. Merging never takes a
 * lesson or a best score away, so this can be run again at any time, before and
 * after the site starts using the shared copy.
 *
 * `accountExists` asks Clerk. Accounts deleted before this site recorded
 * deletions, and one deleted a moment ago whose webhook is still on its way,
 * can have old progress and no record of the deletion.
 */
export async function mergeOldProgress({
    apply,
    accountExists,
}: {
    apply: boolean;
    accountExists: (clerkId: string) => Promise<boolean>;
}): Promise<MergeReport> {
    const report: MergeReport = {
        learners: 0,
        merged: 0,
        lessonsAdded: 0,
        upToDate: 0,
        deletedAccounts: 0,
        unknownAccounts: 0,
        unreadableLessons: 0,
    };
    const old = mongoose.connection
        .collection(OLD_PROGRESS_COLLECTION)
        .find<{ clerkId: string; lessons?: Record<string, unknown> }>({});

    for await (const document of old) {
        const { clerkId } = document;
        report.learners += 1;

        if (await isDeletedAnywhere(clerkId)) {
            report.deletedAccounts += 1;
            continue;
        }

        const theirs = readProgress(document);
        report.unreadableLessons +=
            Object.keys(document.lessons ?? {}).length - Object.keys(theirs.lessons).length;

        const saved = await readSavedProgress(clerkId);
        const merged = mergeProgress(saved, theirs);
        if (sameProgress(merged, saved)) {
            report.upToDate += 1;
            continue;
        }
        if (!(await accountExists(clerkId))) {
            report.unknownAccounts += 1;
            continue;
        }
        if (apply && (await mergeIntoSavedProgress(clerkId, theirs)) === null) {
            report.deletedAccounts += 1;
            continue;
        }
        report.merged += 1;
        report.lessonsAdded +=
            Object.keys(merged.lessons).length - Object.keys(saved.lessons).length;
    }
    return report;
}
