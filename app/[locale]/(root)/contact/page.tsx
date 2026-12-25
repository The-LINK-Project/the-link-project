import { use } from "react";
import { useTranslations } from "next-intl";
import ContactForm from "@/components/contact/ContactForm";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "contactUs" });
    return { title: `${t("headerTitle")} | The LINK Project`, description: t("headerDescription") };
}

export default function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
    // Tells next-intl the locale up front, so the page can be built ahead of
    // time and served from the CDN instead of rendered on every request
    const { locale } = use(params);
    setRequestLocale(locale);
    const t = useTranslations("contactUs");

    return (
        <div className="flex min-h-screen flex-col justify-center px-5 pb-10 pt-20 font-body text-ink md:flex-row">
            <div className="max-w-full md:w-1/2">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-eyebrow">
                    {t("headerCall")}
                </p>
                <h1 className="mb-4 font-heading text-4xl font-bold tracking-tight text-ink sm:text-5xl [&:lang(my)]:leading-[1.4]">
                    {t("headerTitle")}
                </h1>
                <p className="mb-6 text-lg leading-relaxed text-ink-soft">
                    {t("headerDescription")}
                </p>

                <ContactForm />
            </div>
        </div>
    );
}
