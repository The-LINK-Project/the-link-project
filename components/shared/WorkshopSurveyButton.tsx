import React from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ClipboardList } from "lucide-react";
import { Button } from "../ui/button";
import {
    HOME_PAGE_SURVEY_ID,
    getOpenSurvey,
} from "@/constants/survey/feedbackSurvey";

// The way into the running workshop's survey: people in the room are told to
// open the home page and press this. Renders nothing when HOME_PAGE_SURVEY_ID
// is null or that survey has closed.
const WorkshopSurveyButton = () => {
    const t = useTranslations("herosection");
    const survey = HOME_PAGE_SURVEY_ID
        ? getOpenSurvey(HOME_PAGE_SURVEY_ID)
        : null;
    if (!survey) return null;

    return (
        <Button
            asChild
            className="h-auto min-h-13 w-full cursor-pointer gap-2.5 whitespace-normal rounded-[10px] bg-primary px-6 py-3 has-[>svg]:px-6 sm:w-auto sm:has-[>svg]:px-7 text-base font-semibold text-ink transition-transform duration-500 hover:scale-105 hover:bg-primary/90"
        >
            <Link href={survey.path}>
                <ClipboardList className="!h-4 !w-4" strokeWidth={2.5} />
                {t("workshopSurvey")}
            </Link>
        </Button>
    );
};

export default WorkshopSurveyButton;
