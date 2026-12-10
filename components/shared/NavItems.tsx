"use client";
import React from "react";
import { navLinks } from "../../constants";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@clerk/nextjs";

const NavItems = ({ className }: { className?: string }) => {
    const { isSignedIn } = useAuth();
    const filteredLinks = isSignedIn
        ? navLinks.filter(
              (link) => link.name !== "Contact" && link.name !== "About Us",
          )
        : navLinks;
    return (
        <div
            className={cn(
                "flex items-center gap-x-6 xl:gap-x-8 whitespace-nowrap",
                className,
            )}
        >
            {filteredLinks.map((navLink) =>
                navLink.shortName ? (
                    // The short name until the screen fits the full one
                    <Link href={navLink.route} key={navLink.name}>
                        <span className="xl:hidden">{navLink.shortName}</span>
                        <span className="hidden xl:inline">{navLink.name}</span>
                    </Link>
                ) : (
                    <Link href={navLink.route} key={navLink.name}>
                        {navLink.name}
                    </Link>
                ),
            )}
        </div>
    );
};

export default NavItems;
