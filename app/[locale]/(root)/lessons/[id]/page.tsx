import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { LessonCopyProvider } from "@/components/learn/LessonCopyProvider";
import LessonPage from "@/components/learn/LessonFlow";
import { requireSignedIn } from "@/lib/auth";
import { getLesson } from "@/lib/lessons/data";
import { lessonPageCopy } from "@/lib/lessons/pageCopy";

// Progress lives in the browser, and the daily mix changes at midnight, so
// nothing here is worth prerendering.
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const lesson = getLesson(id);
    if (!lesson) notFound();
    // Whose progress to load, known here rather than waited for in the browser.
    const userId = await requireSignedIn();

    return (
        <LessonCopyProvider copy={lessonPageCopy(lesson, await getLocale())}>
            <LessonPage lessonId={id} userId={userId} />
        </LessonCopyProvider>
    );
}
