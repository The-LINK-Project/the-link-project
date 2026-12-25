import type { Metadata } from "next";
import {
    Geist,
    Noto_Sans_Bengali,
    Noto_Sans_Myanmar,
    Noto_Sans_Tamil,
} from "next/font/google";
import "./globals.css";
import Header from "@/components/shared/Header";
import { Analytics } from "@vercel/analytics/react";
import { ClerkProvider } from "@clerk/nextjs";
import ChatbotLauncher from "@/components/chatbot/ChatbotLauncher";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { LANGUAGE_TAGS, routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/site";

// The whole site is set in Geist (`font-sans` in globals.css). It has no Tamil,
// Bengali or Burmese letters, so those come from the Noto Sans made for each.
// They are not preloaded: a browser fetches one only when a page has its script.
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

const notoTamil = Noto_Sans_Tamil({
    variable: "--font-noto-tamil",
    subsets: ["tamil"],
    preload: false,
});

const notoBengali = Noto_Sans_Bengali({
    variable: "--font-noto-bengali",
    subsets: ["bengali"],
    preload: false,
});

const notoMyanmar = Noto_Sans_Myanmar({
    variable: "--font-noto-myanmar",
    subsets: ["myanmar"],
    weight: ["400", "600", "700"],
    preload: false,
});

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: "The LINK Project | AI English Lessons for Migrant Workers",
    description:
        "English learning resources for migrant workers in Singapore through a personalized AI voice assistant",
    keywords: [
        "learn English",
        "AI tutor",
        "practical English",
        "migrant workers",
        "Singapore",
        "ESL",
        "conversational English",
        "real-world English lessons",
    ],
    authors: [{ name: "The LINK Project" }],
    openGraph: {
        title: "The LINK Project | AI English Lessons for Migrant Workers",
        description:
            "English learning resources for migrant workers in Singapore through a personalized AI voice assistant",
        url: SITE_URL,
        siteName: "The LINK Project",
        images: [
            {
                url: "/assets/link_green.png",
                width: 600,
                height: 600,
                alt: "The LINK Project Logo",
            },
        ],
        type: "website",
    },

    robots: {
        index: true,
        follow: true,
    },
};

export function generateStaticParams() {
    return routing.locales.map((locale) => ({ locale }));
}

// Only these namespaces are consumed by "use client" components (via
// useTranslations), so only they are serialized into every page's payload.
// Server components get the full catalog through getTranslations/useTranslations
// on the server and are unaffected. If a client component starts using a new
// namespace, add it here — otherwise it will throw MISSING_MESSAGE at runtime.
const CLIENT_MESSAGE_NAMESPACES = [
    "nav",
    "errorPage",
    "contactUs",
    "lessons",
    "speaking",
    "ethics",
    "assistant",
];

export default async function RootLayout({
    children,
    params,
}: Readonly<{
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}>) {
    const { locale } = await params;

    if (!hasLocale(routing.locales, locale)) {
        notFound();
    }

    setRequestLocale(locale);

    const messages = await getMessages();
    const clientMessages = Object.fromEntries(
        CLIENT_MESSAGE_NAMESPACES.filter((namespace) => namespace in messages).map(
            (namespace) => [namespace, messages[namespace]],
        ),
    );

    return (
        // Signing in or up from anywhere without a page to return to (the
        // header's buttons) leads to the dashboard rather than back to the home page
        // clerkJSVersion: left out, Clerk asks for "the latest 5.x" and its
        // server answers with an uncacheable redirect to the exact version, an
        // extra round trip on every page load before sign-in works. Naming the
        // exact version skips it, and that file is cached for a year. Raise it
        // when upgrading @clerk/nextjs (the version @5 redirects to is the one).
        <ClerkProvider
            clerkJSVersion="5.128.3"
            signInFallbackRedirectUrl="/dashboard"
            signUpFallbackRedirectUrl="/dashboard"
        >
            <html
                lang={LANGUAGE_TAGS[locale]}
                className={`${geist.variable} ${notoTamil.variable} ${notoBengali.variable} ${notoMyanmar.variable}`}
            >
                {/* The container classes live on a wrapper div, NOT on body:
                    dialog scroll-locking injects margin/padding styles onto
                    body, which fights mx-auto and squishes the whole page */}
                <body
                    className="antialiased"
                    suppressHydrationWarning={true}
                >
                    <div className="container mx-auto max-w-7xl">
                        <NextIntlClientProvider messages={clientMessages}>
                            <Header></Header>
                            <ChatbotLauncher></ChatbotLauncher>
                            {children}
                            <Analytics />
                        </NextIntlClientProvider>
                    </div>
                </body>
            </html>
        </ClerkProvider>
    );
}
