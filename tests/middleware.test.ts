import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// middleware.ts with the real next-intl middleware; only Clerk's session is
// faked. Paths are sent percent-encoded, exactly as a browser would.

const clerk = vi.hoisted(() => ({ signedInAs: null as string | null, calls: 0 }));

vi.mock("@clerk/nextjs/server", () => ({
    clerkMiddleware:
        (
            handler: (
                auth: () => Promise<{ userId: string | null }>,
                req: NextRequest,
            ) => unknown,
        ) =>
        (req: NextRequest) => {
            clerk.calls++;
            return handler(async () => ({ userId: clerk.signedInAs }), req);
        },
}));

const { default: middleware } = await import("@/middleware");

const ORIGIN = "https://thelinkproject.org";

async function visit(path: string, signedIn = false) {
    clerk.signedInAs = signedIn ? "user_A" : null;
    const response = (await (middleware as any)(
        new NextRequest(ORIGIN + path),
    )) as Response;
    const location = response.headers.get("location");
    const rewrite = response.headers.get("x-middleware-rewrite");
    return {
        status: response.status,
        location: location ? new URL(location, ORIGIN) : null,
        served: rewrite ? new URL(rewrite, ORIGIN).pathname : null,
    };
}

const isRedirect = (status: number) => status >= 300 && status < 400;

describe("middleware redirects", () => {
    // next-intl decodes the path and drops the tab, leaving //host/...: a
    // redirect to whatever site the link names
    it.each([
        "/en/%09/example.net",
        "/en/%09%09/example.net",
        "/bn/%09/example.net/dashboard",
        "/en/about/%2e%2e/%09/example.net",
        "/en/%09/%09/example.net",
    ])("never sends anyone off the site: %s", async (path) => {
        for (const signedIn of [false, true]) {
            const { status, location } = await visit(path, signedIn);
            if (isRedirect(status)) {
                expect(location?.origin).toBe(ORIGIN);
                // Nor afterwards, from sign-in
                const back = location?.searchParams.get("redirect_url");
                if (back) expect(new URL(back).origin).toBe(ORIGIN);
            }
        }
    });

    // A workshop survey link opened signed out comes back to the survey once
    // the learner has signed in, not to the home page
    it.each([
        ["/mwcsurvey", "/en/sign-in"],
        ["/bn/lessons/mrt-basics?x=1", "/bn/sign-in"],
        // A learner signed out on the dashboard is coming back, not new
        ["/dashboard", "/en/sign-in"],
        ["/bn/dashboard", "/bn/sign-in"],
    ])("sends %s to sign in, and back again afterwards", async (path, signIn) => {
        const { status, location } = await visit(path);
        expect(isRedirect(status)).toBe(true);
        expect(location?.origin).toBe(ORIGIN);
        expect(location?.pathname).toBe(signIn);
        expect(location?.searchParams.get("redirect_url")).toBe(ORIGIN + path);
    });

    // The landing page's button decides on the page itself (sign-up or the
    // dashboard), so middleware must let a signed-out visitor through
    it.each(["/start", "/bn/start"])("lets %s through signed out", async (path) => {
        const { status, location } = await visit(path);
        expect(isRedirect(status) && location?.pathname.includes("/sign-")).toBe(false);
    });

    it("never names another site as the page to come back to", async () => {
        const { status, location, served } = await visit("//example.net/dashboard");
        if (!isRedirect(status)) {
            // No page of ours starts with a host name
            expect(served).toBe("/en/not-found");
            return;
        }
        expect(location?.origin).toBe(ORIGIN);
        const back = location?.searchParams.get("redirect_url");
        if (back) expect(new URL(back).origin).toBe(ORIGIN);
    });
});

describe("middleware guard", () => {
    // Each must reach sign-in/sign-up signed out, whatever it looks like
    it.each([
        "/dashboard",
        "/en/dashboard",
        "/bn/dashboard",
        "/admin",
        "/ta/admin/users",
        "/lessons/mrt-basics",
        "/survey",
        "/homefgsurvey",
        "/mwcsurvey",
        "/bn/mwcsurvey",
        "/legacy",
        "/EN/dashboard",
        "/en/./dashboard",
        "/en/about/../admin",
        "/en/about/%2e%2e/admin",
        // Looks like a public sign-in page. next-intl used to decode %25 and
        // serve the page after it
        "/sign-in/%252e%252e/admin",
        "/bn/sign-in/%252e%252e/dashboard",
        "/sign-up/%252e%252e/lessons/mrt-basics",
        "/about/%252e%252e/admin",
    ])("keeps signed-out visitors out of %s", async (path) => {
        // Follow on-site redirects (locale fixes) the way a browser would;
        // each hop goes through this guard again
        let current = path;
        for (let hop = 0; hop < 5; hop += 1) {
            const { status, location, served } = await visit(current);

            if (!isRedirect(status)) {
                // Not redirected: what is served must be public or a 404. The
                // page is the first part after the locale. A later one is only
                // a value handed to it: /en/sign-in/%252e%252e/admin is the
                // sign-in page, as Next decodes a path once.
                const page = served ?? new URL(ORIGIN + current).pathname;
                expect(page).not.toMatch(
                    /^(\/(en|bn|ta|bu|fi|in))?\/(dashboard|admin|lessons|\w*survey|legacy)(\/|$)/,
                );
                return;
            }

            expect(location?.origin).toBe(ORIGIN);
            if (/\/sign-(in|up)$/.test(location!.pathname)) return;
            current = location!.pathname;
        }
        throw new Error(`Redirect loop from ${path}`);
    });

    it.each([
        "/",
        "/about",
        "/contact",
        "/outreach",
        "/privacy",
        "/budget",
        "/sign-in",
        "/bn",
        "/bn/about",
        "/bn/outreach",
        "/bn/budget",
    ])("lets anyone see %s", async (path) => {
        const { status, location } = await visit(path);
        if (isRedirect(status)) {
            expect(location?.pathname).not.toMatch(/sign-(in|up)/);
        } else {
            expect(status).toBe(200);
        }
    });

    it.each(["/dashboard", "/lessons/mrt-basics", "/bn/dashboard"])(
        "lets a signed-in learner into %s",
        async (path) => {
            const { status, location } = await visit(path, true);
            if (isRedirect(status)) {
                expect(location?.pathname).not.toMatch(/sign-(in|up)/);
            }
        },
    );
});

describe("Clerk on public pages", () => {
    async function clerkRan(path: string, method = "GET") {
        clerk.calls = 0;
        clerk.signedInAs = "user_A";
        await (middleware as any)(new NextRequest(ORIGIN + path, { method }));
        return clerk.calls > 0;
    }

    // Reading these never needs the session, so Clerk is left out of it
    it.each(["/", "/bn", "/about", "/en/outreach", "/ta/privacy", "/contact", "/budget", "/en/budget"])(
        "serves %s without Clerk",
        async (path) => {
            expect(await clerkRan(path)).toBe(false);
        },
    );

    it.each(["/start", "/sign-in", "/dashboard", "/admin", "/bn/admin", "/delete-account", "/api/tutor/session"])(
        "still runs Clerk for %s",
        async (path) => {
            expect(await clerkRan(path)).toBe(true);
        },
    );

    // A server action posts to the page's own address and may call auth()
    it("still runs Clerk for a post to a public page", async () => {
        expect(await clerkRan("/", "POST")).toBe(true);
        expect(await clerkRan("/contact", "POST")).toBe(true);
    });

    // Judged on the page really served, like the sign-in check
    it("does not treat a disguised admin path as public", async () => {
        expect(await clerkRan("/about/%252e%252e/admin")).toBe(true);
    });
});
