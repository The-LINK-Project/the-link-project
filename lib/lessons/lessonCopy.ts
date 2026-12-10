/**
 * The rows of the lesson copy table this browser has been given.
 *
 * `LESSON_CONTENT_COPY` holds every lesson string in eleven languages, about
 * 140 KB gzipped, while a page shows one language and only the strings of the
 * lessons on it. So the browser never imports the table. The server picks out
 * the rows a page can look up (`pageCopy.ts`) and sends them with the page,
 * and `LessonCopyProvider` puts them here before anything on the page is
 * drawn. `localized` and `hasTranslation` read from here, so the text is there
 * on the first draw, with no flash of English and no request of its own.
 *
 * Rows are only ever added. A row says the same for every learner, so rows one
 * page brought stay right for the next, and nothing has to be taken back when
 * the learner moves on or changes language.
 *
 * On the server, importing `pageCopy.ts` provides every row, so code there
 * resolves lesson content in any language, as it always has.
 */

// A type only, erased from the build. Importing anything else from there would
// put every language's table back in the browser.
import type { ContentLanguage } from "./contentCopy";

/** Rows of the lesson copy table: by language, then keyed by the English, as there. */
export type LessonCopy = Partial<Record<ContentLanguage, Record<string, string>>>;

// Maps rather than objects, so an English string that happens to be named like
// an object's own property ("constructor") can never read as a row.
const rows = new Map<string, Map<string, string>>();
/** Copies already taken in, so a provider drawn again does not copy its rows again. */
const taken = new WeakSet<LessonCopy>();

export function provideLessonCopy(copy: LessonCopy): void {
    if (taken.has(copy)) return;
    taken.add(copy);
    for (const [language, table] of Object.entries(copy)) {
        if (!table) continue;
        let known = rows.get(language);
        if (!known) {
            known = new Map();
            rows.set(language, known);
        }
        for (const [english, translated] of Object.entries(table)) known.set(english, translated);
    }
}

/** The row for this English in this language, when one has been provided. */
export function lessonCopyRow(language: string, english: string): string | undefined {
    return rows.get(language)?.get(english);
}
