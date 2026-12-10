/**
 * The rows of the lesson copy table each page sends to the browser.
 *
 * Server only: this imports `LESSON_CONTENT_COPY`, every language's table, so
 * a client component must never import it. A server page picks out the rows
 * its screens can look up and hands them to `LessonCopyProvider` (see
 * `lessonCopy.ts`). A learner reading in Burmese gets a few kilobytes of
 * Burmese instead of all eleven languages, and one reading in English, Bengali
 * or Tamil, which the lessons are authored in, gets next to nothing.
 *
 * Each picker has to cover every row its page can ask for, or that text would
 * fall back to English in the browser. `tests/lesson-copy.test.ts` checks them
 * against the whole table.
 */

import { getDailyMix, listLessons, listWorkshopLessons } from "@/lib/lessons/data";
import { DAILY_MIX_ID } from "@/lib/lessons/data/review";
import { speakingMeanings } from "@/lib/speaking/context";

import { isContentLanguage, LESSON_CONTENT_COPY, type ContentLanguage } from "./contentCopy";
import { provideLessonCopy, type LessonCopy } from "./lessonCopy";
import type { Lesson } from "./types";

// Code on the server resolves lesson content in any language, as it always
// has. Only the browser makes do with the rows its page was sent.
provideLessonCopy(LESSON_CONTENT_COPY);

const CONTENT_LANGUAGES = Object.keys(LESSON_CONTENT_COPY) as ContentLanguage[];

/** The table's rows for these English strings, in each of these languages that has a table. */
function pick(languages: readonly string[], strings: Iterable<string>): LessonCopy {
    const wanted = [...new Set(strings)];
    const copy: LessonCopy = {};
    for (const language of languages) {
        if (!isContentLanguage(language)) continue;
        const table = LESSON_CONTENT_COPY[language];
        const picked: Record<string, string> = copy[language] ?? {};
        for (const english of wanted) {
            // Own rows only: a string named like an object property is not a row.
            if (Object.hasOwn(table, english)) picked[english] = table[english];
        }
        if (Object.keys(picked).length > 0) copy[language] = picked;
    }
    return copy;
}

function merge(...copies: LessonCopy[]): LessonCopy {
    const merged: LessonCopy = {};
    for (const copy of copies) {
        for (const [language, rows] of Object.entries(copy) as [ContentLanguage, Record<string, string>][]) {
            merged[language] = { ...merged[language], ...rows };
        }
    }
    return merged;
}

/**
 * The English of every piece of localized text inside a value, however deep.
 * Walked rather than listed field by field, so text added to a lesson in a new
 * place is sent without anyone having to remember this file.
 */
function englishIn(value: unknown, into = new Set<string>()): Set<string> {
    if (Array.isArray(value)) {
        for (const item of value) englishIn(item, into);
    } else if (value !== null && typeof value === "object") {
        const english = (value as { en?: unknown }).en;
        if (typeof english === "string") into.add(english);
        for (const child of Object.values(value)) englishIn(child, into);
    }
    return into;
}

/**
 * The lessons whose text a lesson's screens can show. The daily mix is drawn
 * from every lesson on the learner's own date, which the server cannot know
 * (its midnight is not theirs), so it brings every lesson along.
 */
function lessonsBehind(lesson: Lesson): Lesson[] {
    return lesson.id === DAILY_MIX_ID ? [lesson, ...listLessons()] : [lesson];
}

/** Home: the title and goal of every lesson on it, which is all its cards show. */
export function dashboardCopy(language: string): LessonCopy {
    const lessons = [...listLessons(), ...listWorkshopLessons(), getDailyMix()];
    return pick(
        [language],
        lessons.flatMap((lesson) => [lesson.title.en, lesson.goal.en]),
    );
}

/** Everything a lesson can show, in the language the site is read in. */
export function lessonTextCopy(lesson: Lesson, language: string): LessonCopy {
    return pick([language], englishIn(lessonsBehind(lesson)));
}

/**
 * A lesson's own page. On top of its text, every translation prompt in every
 * language: a saved run is checked against the language it was built in,
 * which need not be today's (`restoreSession`), and only prompts are asked
 * about (`appliesToLearner`).
 */
export function lessonPageCopy(lesson: Lesson, language: string): LessonCopy {
    const prompts = lessonsBehind(lesson).flatMap((each) =>
        each.exercises.flatMap((exercise) => (exercise.type === "translateWordBank" ? [exercise.prompt.en] : [])),
    );
    return merge(lessonTextCopy(lesson, language), pick(CONTENT_LANGUAGES, prompts));
}

/**
 * Speaking practice. The learner can pick the tutor's language from all of
 * them, not only the site's, and each goal's meaning is sent to the tutor in
 * that language (`buildSpeakingContext`), so every language comes along.
 */
export function speakingCopy(lesson: Lesson): LessonCopy {
    return pick(
        CONTENT_LANGUAGES,
        speakingMeanings(lesson).map((meaning) => meaning.en),
    );
}
