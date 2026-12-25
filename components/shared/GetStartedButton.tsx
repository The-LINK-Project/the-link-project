import React from "react";
import { Button } from "../ui/button";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

// Sign up for someone new, their lessons for anyone signed in (see /start).
const GetStartedButton = () => {
    const t = useTranslations("getstartedbutton");
    return (
        <Button
            asChild
            className="h-auto min-h-13 w-full cursor-pointer gap-2.5 whitespace-normal rounded-[10px] bg-ink px-6 py-3 has-[>svg]:px-6 sm:w-auto sm:has-[>svg]:px-7 text-base font-semibold text-white transition-transform duration-500 hover:scale-105 hover:bg-ink/90"
        >
            <Link href="/start">
                {t("start")}
                <ArrowRight className="!h-4 !w-4" strokeWidth={2.5} />
            </Link>
        </Button>
    );
};

export default GetStartedButton;
