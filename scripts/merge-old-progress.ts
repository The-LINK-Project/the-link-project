import { config } from "dotenv";
import mongoose from "mongoose";
import { mergeOldProgress } from "../lib/progress/mergeOld";

// Load .env.local before reading process.env
config({ path: ".env.local" });
config();

// Merges the lesson progress this site kept in its own database ("Users",
// collection "learnerprogress") into the copy it now shares with the mobile app
// ("link_mobile", collection "progress"). Run it just before the site that uses
// the shared copy goes live, so nobody finds their lessons gone, and once more
// just after, for lessons finished in between. Safe to run any number of times:
// a merge never takes a lesson or a best score away, and the old documents are
// only read, so they stay as a backup.
//
// Needs MONGODB_URI and CLERK_SECRET_KEY. Both Clerk instances' learners are in
// the one database, and only accounts the key's own instance knows are merged:
// use the live key (sk_live_) for real learners. With the test key every real
// learner is counted as "not in Clerk" and left alone.
//
// DRY RUN by default: prints counts, never names or IDs. Run with --apply to merge.

/** Whether Clerk has the account. Anything but a clear yes or no stops the run. */
async function accountExists(clerkId: string): Promise<boolean> {
    for (let tries = 0; ; tries++) {
        const response = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(clerkId)}`, {
            headers: { Authorization: `Bearer ${process.env.CLERK_SECRET_KEY}` },
        });
        if (response.ok) return true;
        if (response.status === 404) return false;
        if (response.status !== 429 || tries >= 5) {
            throw new Error(`Clerk answered ${response.status}`);
        }
        await new Promise((resolve) => setTimeout(resolve, 10_000));
    }
}

async function run() {
    const apply = process.argv.includes("--apply");

    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is missing");
    const key = process.env.CLERK_SECRET_KEY;
    if (!key) throw new Error("CLERK_SECRET_KEY is missing");
    console.log(`Clerk: ${key.startsWith("sk_live_") ? "live" : "TEST"} instance`);

    // Same dbName the app uses in lib/database/index.ts
    await mongoose.connect(uri, { dbName: "Users" });
    const report = await mergeOldProgress({ apply, accountExists });

    console.log(`Learners with old progress:      ${report.learners}`);
    console.log(`${apply ? "Merged" : "Would merge"}:`.padEnd(33) + report.merged);
    console.log(`Lessons added to the shared copy: ${report.lessonsAdded}`);
    console.log(`Already up to date:              ${report.upToDate}`);
    console.log(`Skipped, account deleted:        ${report.deletedAccounts}`);
    console.log(`Skipped, not in Clerk:           ${report.unknownAccounts}`);
    console.log(`Malformed lessons left behind:   ${report.unreadableLessons}`);
    if (!apply) {
        console.log(
            "Dry run — nothing written. Re-run with `npm run migration:merge-old-progress -- --apply` to merge.",
        );
    }
    await mongoose.disconnect();
}

run()
    .then(() => {
        process.exit(0);
    })
    .catch((error) => {
        console.error("Merging old progress failed:", error);
        process.exit(1);
    });
