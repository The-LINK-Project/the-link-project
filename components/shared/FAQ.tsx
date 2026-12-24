import React from "react";
import { frequentlyAskedQuestions } from "../../constants";
import { ChevronDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";

const FAQ = () => {
    const t = useTranslations("faq");

    return (
        <div className="py-24">
            <div className="mb-12 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-eyebrow">
                    FAQ
                </p>
                <h2 className="mt-4 font-heading text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl [&:lang(my)]:leading-[1.4]">
                    Frequently Asked Questions
                </h2>
            </div>

            <div className="mx-auto max-w-3xl px-6">
                {/* Plain <details> rather than a script-driven accordion: no
                    JavaScript to download, and the answers are in the page for
                    search engines and find-in-page. Sharing a name keeps one
                    open at a time, as before. The opening animation is in
                    globals.css (.faq-item). */}
                <div className="flex flex-col gap-3.5">
                    {frequentlyAskedQuestions.map((faq) => (
                        <details
                            key={faq.questionKey}
                            name="faq"
                            className="faq-item group rounded-2xl border border-hairline bg-surface px-6 shadow-[0_6px_18px_rgba(30,39,35,0.04)]"
                        >
                            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 rounded-md py-5 text-left text-lg font-bold text-ink outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                                {t(faq.questionKey)}
                                <ChevronDownIcon
                                    aria-hidden
                                    className="pointer-events-none mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                                />
                            </summary>
                            <p className="pb-4 text-base leading-relaxed text-ink-soft">
                                {t(faq.answerKey)}
                            </p>
                        </details>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default FAQ;
