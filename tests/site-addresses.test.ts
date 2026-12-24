import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { LANGUAGE_TAGS, routing } from "@/i18n/routing";
import nextConfig from "@/next.config";

const clerk = vi.hoisted(() => ({ signedInAs: null as string | null }));
vi.mock("@clerk/nextjs/server", () => ({
    clerkMiddleware:
        (handler: (auth: () => Promise<{ userId: string | null }>, req: NextRequest) => unknown) =>
        (req: NextRequest) =>
            handler(async () => ({ userId: clerk.signedInAs }), req),
}));
const { default: middleware } = await import("@/middleware");

const ORIGIN = "https://www.thelinkproject.org";
const APP = join(import.meta.dirname, "../app");

/** Every page in app/[locale], as the address it answers. */
function pageAddresses(): string[] {
    return (readdirSync(APP, { recursive: true }) as string[])
        .filter((file) => file.endsWith(`${sep}page.tsx`))
        .map((file) => relative("[locale]", file).split(sep).slice(0, -1))
        .map((parts) => "/" + parts.filter((part) => !part.startsWith("(")).join("/"))
        .filter((address) => address !== "/[...rest]")
        .map((address) => address.replace(/\/\[\[.*?\]\]/g, "").replace(/\[.*?\]/g, "1"));
}

async function visit(path: string, signedInAs: string | null = null) {
    clerk.signedInAs = signedInAs;
    const response = (await (middleware as any)(new NextRequest(ORIGIN + path))) as Response;
    const at = (header: string) => {
        const value = response.headers.get(header);
        return value ? new URL(value, ORIGIN).pathname : null;
    };
    return {
        redirect: at("location"),
        served: at("x-middleware-rewrite"),
        link: response.headers.get("link"),
    };
}

describe("addresses that are not pages", () => {
    it.each([
        ["/abuot", "/en/not-found"],
        ["/bn/abuot", "/bn/not-found"],
        ["/dashbord/x", "/en/not-found"],
        ["/dashboards", "/en/not-found"],
    ])("shows a signed-out visitor to %s the not-found page", async (path, served) => {
        expect(await visit(path)).toMatchObject({ redirect: null, served });
    });

    it("has nothing at the address the not-found page is served from", () => {
        expect(pageAddresses().some((address) => address.startsWith("/not-found"))).toBe(false);
    });
});

describe("addresses that are pages", () => {
    const addresses = pageAddresses();

    it("finds the pages", () => {
        expect(addresses).toEqual(expect.arrayContaining(["/", "/dashboard", "/lessons/1", "/admin"]));
    });

    // A page missing from middleware.ts would look like a wrong address to
    // anyone signed out, so a shared link to it would seem broken
    it.each(addresses)("never calls %s not found", async (address) => {
        const { served } = await visit(`/bn${address === "/" ? "" : address}`);
        expect(served).not.toBe("/bn/not-found");
    });
});

describe("the old lessons and games addresses", () => {
    it("all lead to a page that exists", async () => {
        const pages = new Set(pageAddresses());
        const redirects = await (nextConfig as any).redirects();
        const fixed = redirects
            .map((redirect: { destination: string }) => redirect.destination.replace("/:locale", ""))
            .filter((destination: string) => !destination.includes(":"));
        expect(fixed.length).toBeGreaterThan(0);
        for (const destination of fixed) expect(pages).toContain(destination);
    });
});

describe("what search engines and browsers are told", () => {
    it("names real languages", () => {
        for (const locale of routing.locales) {
            const tag = LANGUAGE_TAGS[locale];
            expect(new Intl.DisplayNames("en", { type: "language" }).of(tag)).toBe(
                { en: "English", bn: "Bangla", ta: "Tamil", bu: "Burmese", fi: "Filipino", in: "Indonesian" }[locale],
            );
        }
    });

    it("lists public pages only, each in every language", async () => {
        const entries = sitemap();
        expect(entries.length % routing.locales.length).toBe(0);
        expect(entries.map((entry) => entry.url)).toContain(`${ORIGIN}/bu/about`);
        for (const { url, alternates } of entries) {
            expect(Object.keys(alternates!.languages!)).toEqual([
                ...Object.values(LANGUAGE_TAGS),
                "x-default",
            ]);
            const { redirect, served } = await visit(new URL(url).pathname);
            expect(redirect).toBeNull();
            expect(served ?? "").not.toMatch(/not-found|budget/);
        }
        expect(robots().sitemap).toBe(`${ORIGIN}/sitemap.xml`);
    });

    it("leaves the made-up language codes out of the headers", async () => {
        expect((await visit("/bn/about")).link).toBeNull();
    });
});
