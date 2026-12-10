import { notFound } from "next/navigation";

import { LessonCopyProvider } from "@/components/learn/LessonCopyProvider";
import SpeakPage from "@/components/speaking/SpeakFlow";
import { requireSignedIn } from "@/lib/auth";
import { getLesson } from "@/lib/lessons/data";
import { speakingCopy } from "@/lib/lessons/pageCopy";

export const dynamic = "force-dynamic";

export default async function Page({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ words?: string | string[]; phrases?: string | string[] }>;
}) {
    const { id } = await params;
    const lesson = getLesson(id);
    if (!lesson) notFound();
    const { words, phrases } = await searchParams;
    const single = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);
    // Whose progress to load, known here rather than waited for in the browser.
    const userId = await requireSignedIn();

    return (
        <LessonCopyProvider copy={speakingCopy(lesson)}>
            <SpeakPage lessonId={id} userId={userId} words={single(words)} phrases={single(phrases)} />
        </LessonCopyProvider>
    );
}
