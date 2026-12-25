import mongoose from "mongoose";

/**
 * Finished lessons, one document per learner, keyed by Clerk id.
 *
 * Shared with the mobile app, so that a lesson finished on a laptop is finished
 * on the phone as well. It lives in the app's database rather than this site's
 * ("Users"), on the same cluster, and the app's API reads and writes the same
 * documents (`apps/api/src/progress.ts` in the-link-mobile). Keep the two in
 * step: the fields here, the `version` check in `lib/progress/saved.ts`, and the
 * merge rule in `lib/progress/model.ts`.
 *
 * Holds only what was finished and how well: no answers, no recordings, no
 * transcript, and not the half-finished run, which stays in the browser. The
 * shape of `lessons` is checked in `learnerProgress.actions.ts` before it is
 * ever written, so it is stored as a plain object.
 */
export const MOBILE_DB_NAME = "link_mobile";

/**
 * Where this site kept progress before it was shared, in its own database.
 * Nothing reads it now. The documents stay as a backup of what was merged
 * across (`scripts/merge-old-progress.ts`), and go when their account does.
 */
export const OLD_PROGRESS_COLLECTION = "learnerprogress";

const learnerProgressSchema = new mongoose.Schema(
    {
        clerkId: { type: String, required: true, unique: true },
        lessons: { type: mongoose.Schema.Types.Mixed, required: true, default: {} },
        /** Counts writes, so a save can tell whether another landed since it read. */
        version: { type: Number },
    },
    {
        // The app's API writes `updatedAt` and nothing else of its own
        timestamps: { createdAt: false, updatedAt: true },
        versionKey: false,
        collection: "progress",
        minimize: false,
    },
);

// The same connection and pool as every other model, pointed at the other database
const mobileDb = mongoose.connection.useDb(MOBILE_DB_NAME, { useCache: true });

const LearnerProgress =
    mobileDb.models.LearnerProgress || mobileDb.model("LearnerProgress", learnerProgressSchema);

export default LearnerProgress;
