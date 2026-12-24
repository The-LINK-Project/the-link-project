import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
    // rate-limiter-flexible: its index eagerly requires optional backends
    // (e.g. drizzle-orm) that aren't installed; keeping it external stops
    // webpack from trying to resolve them at build time
    serverExternalPackages: ["mongoose", "rate-limiter-flexible"],
    images: {
        // AVIF is about a quarter smaller than WebP for photos; browsers
        // without it still get WebP
        formats: ["image/avif", "image/webp"],
        // Resized images are kept for 31 days, by the CDN and the browser,
        // instead of being checked again on every visit. So a picture that
        // changes needs a new file name, or visitors keep the old one.
        minimumCacheTTL: 2678400,
    },
    // Lesson recordings are named after what they say, so a file never
    // changes: a phone keeps it for good instead of asking again each play.
    async headers() {
        return [
            {
                source: "/lessons/audio/:file*",
                headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
            // The face blur tool's models (17 MB and 14 MB) never change under
            // the same name either, so a browser downloads them once.
            {
                source: "/face-blur/:file*",
                headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
        ];
    },
    // The older conversation lessons, games and quiz results now live under
    // /legacy, unlinked. Old bookmarks and shared links still reach them.
    // Temporary (307), so the old addresses can be given to something else.
    async redirects() {
        const locale = ":locale(bn|ta|bu|fi|in|en)";
        // Redirects run before files in public/ are served, and the games'
        // pictures live in public/games/icons, so that folder is left alone.
        const rest = ":path((?!icons(?:/|$)).*)";
        // The learn and games lists became one page, /legacy itself.
        const index = { learn: "/legacy", games: "/legacy", results: "/legacy/results" };
        return (["learn", "games", "results"] as const).flatMap((section) => [
            { source: `/${section}`, destination: index[section], permanent: false },
            { source: `/${section}/${rest}`, destination: `/legacy/${section}/:path`, permanent: false },
            { source: `/${locale}/${section}`, destination: `/:locale${index[section]}`, permanent: false },
            {
                source: `/${locale}/${section}/${rest}`,
                destination: `/:locale/legacy/${section}/:path`,
                permanent: false,
            },
        ]);
    },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
