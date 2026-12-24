// Checks .env.local against .env.example: what is missing, and what nothing
// reads any more. Prints names only, never a value.
//
//   node scripts/check-env.mjs [file]

import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const file = process.argv[2] ?? ".env.local";
if (!existsSync(file)) {
    console.error(`${file} does not exist. Copy .env.example to ${file} and fill it in.`);
    process.exit(1);
}

const example = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
const names = (pattern) => [...example.matchAll(pattern)].map((match) => match[1]);
const expected = names(/^([A-Z][A-Z0-9_]*)=/gm);
const optional = names(/^# ([A-Z][A-Z0-9_]*)=/gm);
const values = parseEnv(readFileSync(file, "utf8"));

const missing = expected.filter((name) => !values[name]);
const unused = Object.keys(values).filter((name) => ![...expected, ...optional].includes(name));

console.log(`${expected.length - missing.length} of ${expected.length} settings filled in`);
for (const name of missing) console.log(`  missing  ${name}`);
for (const name of unused) console.log(`  unused   ${name} (nothing reads it; safe to delete)`);

// The live key on somebody's computer signs in, and can delete, real people
const live = Object.keys(values).filter((name) => /^[sp]k_live_/.test(values[name] ?? ""));
for (const name of live) console.log(`  LIVE     ${name} is the live key; use the pk_test_/sk_test_ one here`);

process.exit(missing.length || live.length ? 1 : 0);
