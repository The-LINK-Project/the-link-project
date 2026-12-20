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
// DRY RUN by default: prints counts, never names or IDs. Run with --apply to merge.

async function run() {
    const apply = process.argv.includes("--apply");

    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is missing");

    // Same dbName the app uses in lib/database/index.ts
    await mongoose.connect(uri, { dbName: "Users" });
    const report = await mergeOldProgress({ apply });

    console.log(`Learners with old progress:      ${report.learners}`);
    console.log(`${apply ? "Merged" : "Would merge"}:`.padEnd(33) + report.merged);
    console.log(`Lessons added to the shared copy: ${report.lessonsAdded}`);
    console.log(`Already up to date:              ${report.upToDate}`);
    console.log(`Skipped, account deleted:        ${report.deletedAccounts}`);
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
