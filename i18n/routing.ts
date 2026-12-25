import { defineRouting } from "next-intl/routing";

/**
 * The site's locale codes are not all real language codes: "bu" is no language,
 * "fi" is Finnish and "in" is the old code for Indonesian. They stay as they are
 * in addresses and file names, but anything that tells a browser, a screen
 * reader or a search engine what language a page is in uses these.
 */
export const LANGUAGE_TAGS = {
  en: "en",
  bn: "bn",
  ta: "ta",
  bu: "my",
  fi: "fil",
  in: "id",
} as const;

export const routing = defineRouting({
  locales: ["en", "bn", "ta", "bu", "fi", "in"],
  defaultLocale: "en",
  localePrefix: "as-needed",
  // next-intl would list each page's other languages in a header under the
  // locale codes above. app/sitemap.ts lists them under the real ones.
  alternateLinks: false,
});
