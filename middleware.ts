import { clerkMiddleware } from "@clerk/nextjs/server";
import createMiddleware from "next-intl/middleware";
import { NextFetchEvent, NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

// Create the intl middleware
const intlMiddleware = createMiddleware(routing);

// Public routes, matched against the locale-stripped pathname. Plain path
// matching (no fake request objects) — API routes never reach here, the
// matcher below excludes them.
const publicRoutePatterns = [
    /^\/$/,
    /^\/delete-account$/,
    /^\/sign-in(\/.*)?$/,
    /^\/sign-up(\/.*)?$/,
    /^\/contact$/,
    /^\/about$/,
    /^\/outreach$/,
    /^\/privacy$/,
    // The Cost Planner: public but unlinked (app/[locale]/(root)/budget).
    /^\/budget$/,
    // Sends on to sign-up or the dashboard itself (app/[locale]/(root)/start).
    /^\/start$/,
];

const isPublicPath = (path: string) =>
    publicRoutePatterns.some((pattern) => pattern.test(path));

// The first part of every address that needs signing in (and /admin, below).
// Any other address isn't a page, so someone signed out is shown "not found"
// for it rather than asked to sign in. A new page left off this list does the
// same: tests/site-addresses.test.ts checks that none is.
const signedInSections = new Set([
    "dashboard",
    "ethics",
    "homefgsurvey",
    "legacy",
    "lessons",
    "mwcsurvey",
    "survey",
]);

const isUnknownPath = (path: string) => !signedInSections.has(path.split("/")[1]);

const isAdminPath = (path: string) =>
    path === "/admin" || path.startsWith("/admin/");

// Pages anyone can read that never ask the server who is signed in (the header
// finds out in the browser). Opening one skips Clerk's middleware altogether:
// it checks the session on every request it sees, and for a signed-in visitor
// whose short-lived token has run out that means two extra redirects through
// Clerk before the page even starts. Sign-in, sign-up, /start and
// delete-account keep Clerk, as do form posts and server actions (they post to
// the page's own address and may call auth()).
const clerkFreePatterns = [/^\/$/, /^\/about$/, /^\/budget$/, /^\/contact$/, /^\/outreach$/, /^\/privacy$/];

const isClerkFreePath = (path: string) =>
    clerkFreePatterns.some((pattern) => pattern.test(path));

type Routed =
    | { response: NextResponse }
    | { response?: undefined; intlResponse: NextResponse | undefined; locale: string; normalizedPath: string };

/**
 * Runs the locale handling and works out which page will really be served.
 * Returns a response when it is a redirect (already checked to stay on this
 * site), otherwise the served page's locale and its locale-stripped path.
 */
function route(req: NextRequest): Routed {
    const { pathname } = req.nextUrl;

    // Handle internationalization first
    const intlResponse = intlMiddleware(req);

    if (intlResponse && intlResponse.status >= 300 && intlResponse.status < 400) {
        // next-intl decodes the path before rebuilding it, so a crafted one
        // like /en/%09/evil.com comes back as //evil.com: a redirect off the
        // site. Only ever send people somewhere on this one
        const location = intlResponse.headers.get("location");
        if (location && new URL(location, req.url).origin !== req.nextUrl.origin) {
            return { response: NextResponse.redirect(new URL("/", req.url)) };
        }
        return { response: intlResponse };
    }

    // Guard the page that will actually be served, not the path as typed.
    // next-intl decodes the URL once more on its way to the rewrite, so
    // /sign-in/%252e%252e/admin looks like a public sign-in page here but is
    // served as /en/admin
    const rewrite = intlResponse?.headers.get("x-middleware-rewrite");
    const servedPath = rewrite ? new URL(rewrite, req.url).pathname : pathname;

    // Extract locale from the served path for auth redirects
    let locale = routing.defaultLocale;
    const segments = servedPath.split("/").filter(Boolean);

    if (segments.length > 0 && routing.locales.includes(segments[0] as any)) {
        locale = segments[0] as any;
    }

    // Strip the locale prefix for route matching
    const pathForMatching =
        segments.length > 0 && routing.locales.includes(segments[0] as any)
            ? "/" + segments.slice(1).join("/")
            : servedPath;

    const normalizedPath = pathForMatching || "/";
    return { intlResponse, locale, normalizedPath };
}

// API routes and Next.js internals. Static assets are excluded by the matcher
// below — never short-circuit on a bare "." here, since a dot can be injected
// into any dynamic segment (e.g. /en/learn/1./quiz).
const isInternalPath = (pathname: string) =>
    pathname.startsWith("/api/") || pathname.startsWith("/_next/") || pathname.startsWith("/_vercel/");

const withClerk = clerkMiddleware(async (auth, req: NextRequest) => {
    if (isInternalPath(req.nextUrl.pathname)) {
        return NextResponse.next();
    }

    const routed = route(req);
    if (routed.response) return routed.response;
    const { intlResponse, locale, normalizedPath } = routed;

    // Signing in brings the learner back to the page they were opening (a
    // survey link from a workshop QR code, a lesson), not the home page. It is
    // this request's own URL, so it cannot name another site: rebuilding it
    // from the path would turn //example.net into one.
    const withReturn = (path: string) => {
        const url = new URL(path, req.url);
        url.searchParams.set("redirect_url", req.url);
        return url;
    };

    // Only protected routes pay for the auth() call — public pages
    // (landing, about, contact, sign-in/up) skip Clerk entirely
    if (isAdminPath(normalizedPath)) {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.redirect(withReturn(`/${locale}/sign-in`));
        }
    } else if (!isPublicPath(normalizedPath)) {
        const { userId } = await auth();
        if (!userId && isUnknownPath(normalizedPath)) {
            // Served as an address that can never be a page, whatever was asked
            // for, so this lets nobody into anything (app/[locale]/[...rest])
            // The status is set here because loading.tsx has the page start
            // sending, as a 200, before it finds there is nothing to show.
            return NextResponse.rewrite(new URL(`/${locale}/not-found`, req.url), { status: 404 });
        }
        if (!userId) {
            // Sign in, the dashboard included: someone signed out there is
            // most likely coming back, and progress belongs to the account
            // they had. Sign-in links to sign-up for anyone new, and the
            // landing page's own button goes to sign-up (see /start).
            return NextResponse.redirect(withReturn(`/${locale}/sign-in`));
        }
    }

    // Return the intl response or continue
    return intlResponse || NextResponse.next();
});

export default function middleware(req: NextRequest, event: NextFetchEvent) {
    const isRead = req.method === "GET" || req.method === "HEAD";
    if (isRead && !isInternalPath(req.nextUrl.pathname)) {
        const routed = route(req);
        if (routed.response) return routed.response;
        if (isClerkFreePath(routed.normalizedPath)) {
            return routed.intlResponse || NextResponse.next();
        }
    }
    return withClerk(req, event);
}

export const config = {
    matcher: [
        // Skip internal paths (_next, _vercel), API routes, and real static
        // assets. Only genuine file extensions anchored at the end of the path
        // are excluded — a bare "." must not switch the auth gate off.
        "/((?!api|_next|_vercel|.*\\.(?:ico|png|jpe?g|gif|svg|webp|avif|css|js|mjs|map|txt|xml|json|webmanifest|woff2?|ttf|otf|eot|mp4|webm|mp3|wav|pdf|onnx)$).*)",
        // The speaking tutor checks the session with auth(), which only works
        // on requests Clerk's middleware has seen. The handler above passes
        // every /api/ path straight through, so nothing else changes for it.
        "/api/tutor/(.*)",
    ]
};
