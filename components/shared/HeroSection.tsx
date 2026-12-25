import React from "react";
import GetStartedButton from "./GetStartedButton";
import WorkshopSurveyButton from "./WorkshopSurveyButton";
import AwardBadge from "./AwardBadge";
import Tape from "./Tape";
import { useTranslations } from "next-intl";

const HeroSection = () => {
    const t = useTranslations("herosection");

    // The wordmark gets a torn "tape" highlight behind the word LINK.
    // We split the translated name on that word so non-Latin locales (which
    // localise the brand) simply render the plain wordmark with no markup.
    const name = t("name");
    const [before, after, ...rest] = name.split("LINK");
    const hasLink = rest.length === 0 && after !== undefined;

    // A word joiner keeps "AI-powered" from breaking at its hyphen
    const tagline = `${t("header1")} ${t("header2")}`.replaceAll("AI-", "AI-\u2060");

    return (
        <section className="flex flex-col items-center px-5 pb-8 pt-10 text-center sm:px-6 sm:pb-14 sm:pt-16">
            <AwardBadge />

            <h1 className="isolate mt-6 text-balance font-heading text-[clamp(2.25rem,11.4vw,4rem)] font-bold leading-[1.1] tracking-[-0.045em] text-ink [word-spacing:0.08em] sm:mt-7 sm:text-[clamp(4rem,8vw,7.25rem)] [&:lang(my)]:leading-[1.4]">
                {hasLink ? (
                    <>
                        {before}
                        <Tape>LINK</Tape>
                        {after}
                    </>
                ) : (
                    name
                )}
            </h1>

            <p className="mt-5 max-w-xl text-balance text-[17px] leading-normal text-ink-soft sm:mt-7 sm:text-xl">
                {tagline}
            </p>

            <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:mt-9 sm:w-auto sm:flex-row sm:flex-wrap">
                <GetStartedButton />
                <WorkshopSurveyButton />
            </div>
        </section>
    );
};

export default HeroSection;
