"use client";
import React from "react";
import { navLinks } from "../../constants";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useAuth } from "@clerk/nextjs";

const NavItems = ({ className }: { className?: string }) => {
    const t = useTranslations("nav");
    const { isSignedIn } = useAuth();
    const pathname = usePathname();
    const filteredLinks = isSignedIn
        ? navLinks.filter(
              (link) => link.key !== "contact" && link.key !== "about",
          )
        : navLinks;
    // Faded rather than grey, as the header is light on the outreach page's green
    const linkProps = (route: string) => ({
        href: route,
        "aria-current": pathname === route ? ("page" as const) : undefined,
        className:
            "opacity-75 transition-opacity hover:opacity-100 aria-[current=page]:opacity-100",
    });
    return (
        <div
            className={cn(
                "flex items-center gap-x-6 xl:gap-x-8 whitespace-nowrap text-[15px] font-medium [&:not(:lang(en))]:gap-x-4",
                className,
            )}
        >
            {filteredLinks.map((navLink) =>
                "shortKey" in navLink ? (
                    // The short name until the screen fits the full one
                    <Link key={navLink.key} {...linkProps(navLink.route)}>
                        <span className="xl:hidden">{t(navLink.shortKey)}</span>
                        <span className="hidden xl:inline">{t(navLink.key)}</span>
                    </Link>
                ) : (
                    <Link key={navLink.key} {...linkProps(navLink.route)}>
                        {t(navLink.key)}
                    </Link>
                ),
            )}
        </div>
    );
};

export default NavItems;
