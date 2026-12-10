import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import PromptPractice from "@/components/chatbot/PromptPractice";
import { LessonCopyProvider } from "@/components/learn/LessonCopyProvider";
import { requireSignedIn } from "@/lib/auth";
import { getLesson } from "@/lib/lessons/data";
import { lessonTextCopy } from "@/lib/lessons/pageCopy";

export const dynamic = "force-dynamic";

// Only a lesson about AI ends in prompting practice.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const lesson = getLesson(id);
    if (!lesson?.chatPractice) notFound();
    // Whose conversation to show again, known here rather than waited for in the browser.
    const owner = await requireSignedIn();

    return (
        <LessonCopyProvider copy={lessonTextCopy(lesson, await getLocale())}>
            <PromptPractice lessonId={id} owner={owner} />
        </LessonCopyProvider>
    );
}
