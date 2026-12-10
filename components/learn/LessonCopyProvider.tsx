"use client";

import type { ReactNode } from "react";

import { provideLessonCopy, type LessonCopy } from "@/lib/lessons/lessonCopy";

/**
 * Hands the lesson copy a page was sent (see `lib/lessons/pageCopy.ts`) to
 * `localized` and `hasTranslation`, before anything inside is drawn.
 *
 * Done while rendering rather than in an effect: effects run after the
 * children have drawn, and the children would draw in English first. Taking
 * rows in is safe to repeat, and only ever adds rows that say the same for
 * every learner, so a render that React throws away leaves nothing wrong.
 */
export function LessonCopyProvider({ copy, children }: { copy: LessonCopy; children: ReactNode }) {
    provideLessonCopy(copy);
    return <>{children}</>;
}
