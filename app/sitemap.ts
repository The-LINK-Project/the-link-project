import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { LANGUAGE_TAGS, routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/site";

// The pages anyone can read and might search for. The Cost Planner is public
// too, but asks not to be listed (app/[locale]/(root)/budget).
const PAGES = ["/", "/about", "/contact", "/outreach", "/privacy", "/delete-account"];

export default function sitemap(): MetadataRoute.Sitemap {
    return PAGES.flatMap((href) => {
        const url = (locale: (typeof routing.locales)[number]) =>
            SITE_URL + getPathname({ href, locale });
        const languages = {
            ...Object.fromEntries(
                routing.locales.map((locale) => [LANGUAGE_TAGS[locale], url(locale)]),
            ),
            "x-default": url(routing.defaultLocale),
        };
        return routing.locales.map((locale) => ({ url: url(locale), alternates: { languages } }));
    });
}
