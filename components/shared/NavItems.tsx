"use client";
import React from "react";
import { navLinks } from "../../constants";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useAuth } from "@clerk/nextjs";

const NavItems = ({ className }: { className?: string }) => {
    const t = useTranslations("nav");
    const { isSignedIn } = useAuth();
    const filteredLinks = isSignedIn
        ? navLinks.filter(
              (link) => link.key !== "contact" && link.key !== "about",
          )
        : navLinks;
    return (
        <div
            className={cn(
                "flex items-center gap-x-6 xl:gap-x-8 whitespace-nowrap [&:not(:lang(en))]:gap-x-4",
                className,
            )}
        >
            {filteredLinks.map((navLink) =>
                "shortKey" in navLink ? (
                    // The short name until the screen fits the full one
                    <Link href={navLink.route} key={navLink.key}>
                        <span className="xl:hidden">{t(navLink.shortKey)}</span>
                        <span className="hidden xl:inline">{t(navLink.key)}</span>
                    </Link>
                ) : (
                    <Link href={navLink.route} key={navLink.key}>
                        {t(navLink.key)}
                    </Link>
                ),
            )}
        </div>
    );
};

export default NavItems;
