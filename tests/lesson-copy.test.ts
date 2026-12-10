import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

import { routing } from "@/i18n/routing";
import { LESSON_CONTENT_COPY } from "@/lib/lessons/contentCopy";
import { getDailyMix, listLessons, listWorkshopLessons } from "@/lib/lessons/data";
import { DAILY_MIX_ID } from "@/lib/lessons/data/review";
import { FIRST_LANGUAGES } from "@/lib/lessons/languages";
import type { LessonCopy } from "@/lib/lessons/lessonCopy";
import { hasTranslation, localized } from "@/lib/lessons/localized";
import { dashboardCopy, lessonPageCopy, lessonTextCopy, speakingCopy } from "@/lib/lessons/pageCopy";
import type { Lesson, Localized } from "@/lib/lessons/types";
import { buildSpeakingContext, runFromParams, speakingOwed, TUTOR_LANGUAGES } from "@/lib/speaking/context";

// The lesson copy table stays on the server, and each page sends the browser
// only the rows it can look up (lib/lessons/pageCopy.ts). A row a page forgot
// would quietly show English, so every page is checked here against the whole
// table: a browser given only that page's rows must show exactly what the
// server, which has every row, shows.
//
// `localized` and `hasTranslation` imported above are the server's: importing
// pageCopy provided every row to them.

const TABLE = LESSON_CONTENT_COPY as Record<string, Record<string, string>>;
const SITE_LANGUAGES: readonly string[] = routing.locales;
const HOME_LESSONS = [...listLessons(), ...listWorkshopLessons(), getDailyMix()];

/** A browser that has loaded one page: fresh lesson modules, given only that page's rows. */
async function browserGiven(copy: LessonCopy) {
    vi.resetModules();
    const [{ provideLessonCopy }, lessons, speaking] = await Promise.all([
        import("@/lib/lessons/lessonCopy"),
        import("@/lib/lessons/localized"),
        import("@/lib/speaking/context"),
    ]);
    provideLessonCopy(copy);
    return { ...lessons, ...speaking };
}

/** Every piece of localized text in a value, however deep. */
function localizedIn(value: unknown, into: Localized[] = []): Localized[] {
    if (Array.isArray(value)) {
        for (const item of value) localizedIn(item, into);
    } else if (value !== null && typeof value === "object") {
        if (typeof (value as { en?: unknown }).en === "string") into.push(value as Localized);
        for (const child of Object.values(value)) localizedIn(child, into);
    }
    return into;
}

function translationPrompts(lessons: Lesson[]): Localized[] {
    return lessons.flatMap((lesson) =>
        lesson.exercises.flatMap((exercise) => (exercise.type === "translateWordBank" ? [exercise.prompt] : [])),
    );
}

/** How lesson content was resolved before the table left the browser. */
function fromWholeTable(value: Localized, language: string): string {
    const authored = (value as Record<string, string | undefined>)[language];
    if ((language === "bn" || language === "ta" || language === "hi") && authored) return authored;
    return (Object.hasOwn(TABLE, language) && TABLE[language][value.en]) || value.en;
}

describe("lesson copy on the server", () => {
    it("resolves every lesson in every language from the whole table, as before", () => {
        for (const lesson of HOME_LESSONS) {
            for (const value of localizedIn(lesson)) {
                for (const language of FIRST_LANGUAGES) {
                    expect(localized(value, language)).toBe(fromWholeTable(value, language));
                }
            }
        }
    });
});

describe("lesson copy in the browser", () => {
    it("has no rows the page did not send", async () => {
        // Were the whole table still bundled in, this would come back translated.
        const title = listLessons()[0].title;
        expect(TABLE.bu[title.en]).toBeTruthy();
        const browser = await browserGiven({});
        expect(browser.localized(title, "bu")).toBe(title.en);
        expect(browser.hasTranslation(title, "bu")).toBe(false);
    });

    it("sends Home only the learner's own language, and nothing for languages lessons are written in", () => {
        for (const language of ["en", "bn", "ta"]) expect(dashboardCopy(language)).toEqual({});
        for (const language of ["bu", "fi", "in"]) {
            expect(Object.keys(dashboardCopy(language))).toEqual([language]);
        }
    });

    it("shows Home's cards as the server would", async () => {
        for (const language of SITE_LANGUAGES) {
            const browser = await browserGiven(dashboardCopy(language));
            for (const lesson of HOME_LESSONS) {
                expect(browser.localized(lesson.title, language)).toBe(localized(lesson.title, language));
                expect(browser.localized(lesson.goal, language)).toBe(localized(lesson.goal, language));
                expect(browser.speakingOwed(lesson)).toBe(speakingOwed(lesson));
            }
        }
    });

    it("shows a lesson's page as the server would, and picks the same exercises for a saved run", async () => {
        for (const lesson of HOME_LESSONS) {
            // The daily mix can hold any lesson's exercises on the learner's date.
            const behind = lesson.id === DAILY_MIX_ID ? [lesson, ...listLessons()] : [lesson];
            for (const language of SITE_LANGUAGES) {
                const browser = await browserGiven(lessonPageCopy(lesson, language));
                for (const value of localizedIn(behind)) {
                    expect(browser.localized(value, language)).toBe(localized(value, language));
                }
                // A saved run is checked in the language it was built in.
                for (const prompt of translationPrompts(behind)) {
                    for (const runLanguage of FIRST_LANGUAGES) {
                        expect(browser.hasTranslation(prompt, runLanguage)).toBe(hasTranslation(prompt, runLanguage));
                    }
                }
            }
        }
    });

    it("shows prompting practice as the server would", async () => {
        const chat = HOME_LESSONS.filter((lesson) => lesson.chatPractice);
        expect(chat.length).toBeGreaterThan(0);
        for (const lesson of chat) {
            for (const language of SITE_LANGUAGES) {
                const browser = await browserGiven(lessonTextCopy(lesson, language));
                for (const value of localizedIn(lesson)) {
                    expect(browser.localized(value, language)).toBe(localized(value, language));
                }
            }
        }
    });

    it("sends the tutor each goal in whichever language the learner picks", async () => {
        const speakable = HOME_LESSONS.filter((lesson) => lesson.speaking);
        expect(speakable.length).toBeGreaterThan(0);
        for (const lesson of speakable) {
            const browser = await browserGiven(speakingCopy(lesson));
            const run = runFromParams(lesson, {});
            for (const language of TUTOR_LANGUAGES) {
                expect(browser.buildSpeakingContext(lesson, run, language)).toEqual(
                    buildSpeakingContext(lesson, run, language),
                );
            }
        }
    });

    it("leaves every language's table out of the browser's code", () => {
        // Only a server page may import pageCopy, and only pageCopy the table
        // itself: a client component, or any module one imports, pulling it in
        // would put all eleven languages back on every lesson page.
        const root = path.resolve(import.meta.dirname, "..");
        const sources = (dir: string): string[] =>
            readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
                const relative = path.join(dir, entry.name);
                if (entry.isDirectory()) return sources(relative);
                return /\.tsx?$/.test(entry.name) ? [relative] : [];
            });
        const files = ["app", "components", "lib", "hooks", "i18n", "constants"].flatMap((dir) => {
            try {
                return sources(dir);
            } catch {
                return [];
            }
        });
        expect(files.length).toBeGreaterThan(0);

        const importers = (pattern: RegExp) =>
            files.filter((file) => pattern.test(readFileSync(path.join(root, file), "utf8")));
        // `import type` is erased from the build, so it is allowed anywhere.
        expect(importers(/^import\s+(?!type\b)[^;]*?from\s+["'][^"']*\/contentCopy["']/m)).toEqual([
            path.join("lib", "lessons", "pageCopy.ts"),
        ]);
        for (const file of importers(/from\s+["'][^"']*\/pageCopy["']/)) {
            expect(file.startsWith(`app${path.sep}`), file).toBe(true);
            expect(readFileSync(path.join(root, file), "utf8"), file).not.toMatch(/^\s*["']use client["']/);
        }
    });
});
