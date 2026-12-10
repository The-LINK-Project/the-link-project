import React from "react";
import { after } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { getSurveyBannerState } from "@/lib/actions/survey.actions";
import { DASHBOARD_SURVEY_ID } from "@/constants/survey/feedbackSurvey";
import LessonHome from "@/components/learn/LessonHome";
import { LessonCopyProvider } from "@/components/learn/LessonCopyProvider";
import SurveyBanner from "@/components/survey/SurveyBanner";
import { requireSignedIn } from "@/lib/auth";
import { dashboardCopy } from "@/lib/lessons/pageCopy";
import { ensureUserRow } from "@/lib/userSync";

// Per-user data — must never be statically prerendered
export const dynamic = "force-dynamic";

const DashboardPage = async () => {
    // Read now: inside after() the request, and so the session, is gone
    const userId = await requireSignedIn();

    // Only makes the user's row ahead of their first lesson; nothing on this
    // page reads it, so it waits until the page has been sent. The lessons and
    // their progress work without it (progress is kept by Clerk ID), and every
    // action that needs the row makes it itself, so a database hiccup here is
    // only logged
    after(async () => {
        try {
            await ensureUserRow(userId);
        } catch (error) {
            console.error("Couldn't prepare the user's row:", error);
        }
    });

    // Off unless DASHBOARD_SURVEY_ID names a survey (see feedbackSurvey.ts)
    const surveyBannerState = DASHBOARD_SURVEY_ID
        ? await getSurveyBannerState(DASHBOARD_SURVEY_ID)
        : null;
    const t = await getTranslations("dashboard");
    const locale = await getLocale();

    return (
        // Room at the bottom so the last card can scroll clear of the floating chat button
        <section className="p-6 pb-28">
            {surveyBannerState && <SurveyBanner state={surveyBannerState} />}

            <div className="mb-8 flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">
                        {t("headerCall")}
                    </h1>
                    <p className="text-gray-600">{t("headerCall2")}</p>
                </div>
            </div>

            {/* The lessons, the same as the mobile app's Home: what was left
                unfinished, every lesson and where it stands, and the daily mix.
                The older conversation lessons, games and results are kept at
                /legacy, unlinked. The cards' titles come with the page, in
                the learner's language only (see lib/lessons/pageCopy.ts). */}
            <LessonCopyProvider copy={dashboardCopy(locale)}>
                <LessonHome userId={userId} />
            </LessonCopyProvider>
        </section>
    );
};

export default DashboardPage;
