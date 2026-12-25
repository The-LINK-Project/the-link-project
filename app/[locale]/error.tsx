// This one should be kept as use client
"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function ErrorPage() {
    const t = useTranslations("errorPage");

    return (
        <div className="min-h-screen flex flex-col items-center justify-center px-6">
            <div className="text-center max-w-2xl">
                <h1 className="text-3xl sm:text-4xl font-bold mb-4 text-gray-900 [&:lang(my)]:leading-[1.4]">{t("title")}</h1>
                <p className="text-gray-600 mb-8 text-lg">{t("body")}</p>
                <Link
                    href="/"
                    className="inline-block px-6 py-3 rounded-full font-semibold shadow-lg hover:shadow-xl transition duration-300 bg-red-400 hover:bg-red-500 text-white"
                >
                    {t("back")}
                </Link>
            </div>
        </div>
    );
}
