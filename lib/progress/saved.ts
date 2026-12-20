// The saved copy of a learner's finished lessons, shared with the mobile app.
// Deliberately NOT a "use server" file: the caller vouches for the Clerk ID, so
// exporting these as server actions would let anyone read or write anybody's
// progress. Callers connect to the database first.

import mongoose from "mongoose";

import DeletedUser from "@/lib/database/models/deletedUser.model";
import LearnerProgress, { MOBILE_DB_NAME } from "@/lib/database/models/learnerProgress.model";

import { mergeProgress, type LessonRecord, type Progress } from "./model";

/** Far more than a laptop and a phone saving at once will ever need. */
const MAX_SAVE_TRIES = 5;

/**
 * Whether either product has recorded the account as deleted. Whichever the
 * learner deleted it from knows first, and the other hears from Clerk after.
 */
export async function isDeletedAnywhere(clerkId: string): Promise<boolean> {
    const appUsers = mongoose.connection.useDb(MOBILE_DB_NAME, { useCache: true }).collection("users");
    const [here, inApp] = await Promise.all([
        DeletedUser.exists({ _id: clerkId }),
        appUsers.findOne({ clerkId, deletedAt: { $exists: true } }, { projection: { _id: 1 } }),
    ]);
    return Boolean(here || inApp);
}

/** Finished lessons, as the database has them. */
export async function readSavedProgress(clerkId: string): Promise<Progress> {
    const found = await LearnerProgress.findOne({ clerkId })
        .select("lessons")
        .lean<{ lessons?: Record<string, LessonRecord> }>();
    return { lessons: found?.lessons ?? {} };
}

/**
 * Merge `incoming` into the saved copy and return the result, or null when the
 * account has been deleted.
 *
 * The write only lands on the copy it was merged from, and the app's API does
 * the same. A laptop and a phone saving at once both read the same copy; the
 * second write then matches nothing, and it reads again and merges again, so
 * neither one's lesson is lost. Without this, the lesson could be recovered
 * only by the device that took it syncing again.
 */
export async function mergeIntoSavedProgress(
    clerkId: string,
    incoming: Progress,
): Promise<Progress | null> {
    // A session outlives its deleted account by up to a minute
    if (await isDeletedAnywhere(clerkId)) return null;
    // The unique clerkId index is what turns a crossed write into a retry, so
    // it must exist before the first write. Cached by Mongoose after the first.
    await LearnerProgress.init();
    for (let tries = 0; tries < MAX_SAVE_TRIES; tries++) {
        const found = await LearnerProgress.findOne({ clerkId })
            .select("lessons version")
            .lean<{ lessons?: Record<string, LessonRecord>; version?: number }>();
        const merged = mergeProgress({ lessons: found?.lessons ?? {} }, incoming);
        const version = found?.version;
        try {
            // A copy that does not match upserts, and the unique clerkId turns
            // that into a duplicate key: someone else wrote first.
            await LearnerProgress.updateOne(
                { clerkId, version: version ?? { $exists: false } },
                { $set: { lessons: merged.lessons, version: (version ?? 0) + 1 } },
                { upsert: true },
            );
        } catch (error) {
            if ((error as { code?: number }).code !== 11000) throw error;
            continue;
        }
        // Deleted while this was writing (see upsertUserByClerkId)
        if (await isDeletedAnywhere(clerkId)) {
            await LearnerProgress.deleteOne({ clerkId });
            return null;
        }
        return merged;
    }
    throw new Error("Progress kept changing while it was being saved");
}
