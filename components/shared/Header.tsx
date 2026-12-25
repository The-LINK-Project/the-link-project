"use client";
import React from "react";
import Image from "next/image";
import NavItems from "./NavItems";
import { MenuIcon } from "lucide-react";
import { navLinks } from "../../constants";
import { Link } from "@/i18n/navigation";
import { Button } from "../ui/button";
import { SignedIn, SignedOut, UserButton, useAuth } from "@clerk/nextjs";
import LocaleSwitcher from "./LocaleSwitcher";
import { HeaderMenu, headerMenuEntry } from "./HeaderMenu";
import { useTranslations } from "next-intl";

// The header's controls are small to look at, but a thumb needs about 44px:
// each reaches further than it is drawn, so the header looks and lays out the
// same on a 320px phone.
const REACH = "relative after:absolute after:content-['']";
const userButtonReach = { elements: { userButtonTrigger: `${REACH} after:-inset-2` } };

// Plain text, so that Sign up is the one button
const signInLink =
    "inline-flex h-8 items-center whitespace-nowrap rounded-md font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50";

const Header = () => {
    const t = useTranslations("nav");
    const { isSignedIn } = useAuth();
    const filteredLinks = isSignedIn
        ? navLinks.filter(
              (link) => link.key !== "contact" && link.key !== "about",
          )
        : navLinks;

    return (
        // Put away while a lesson fills a phone's screen (see globals.css).
        // Other languages' menus are longer than the English one, so they sit
        // closer together, and on small laptops they get some of the margin.
        <div
            data-site-header
            className="flex flex-row mx-4 sm:mx-8 lg:mx-24 lg:max-xl:[&:not(:lang(en))]:mx-6 justify-between h-16 sm:h-18 items-center py-2"
        >
            <Link href="/" className="flex flex-row gap-1 sm:gap-2 items-center">
                <Image
                    src="/assets/link_green.png"
                    alt="The LINK Project logo"
                    width={32}
                    height={32}
                    className="w-6 h-6 sm:w-8 sm:h-8"
                />
                {/* The short name on phones, and where the full menu first
                    shows and needs the room (lg to xl) */}
                <h1 className="font-bold tracking-tight text-sm sm:text-lg whitespace-nowrap">
                    {/* The smallest phones have room for the logo or the name */}
                    <span className="max-[359px]:hidden sm:hidden lg:inline xl:hidden">LINK</span>
                    <span className="hidden sm:inline lg:hidden xl:inline">
                        The LINK Project
                    </span>
                </h1>
            </Link>
            
            {/* Desktop Navigation: from lg, as the links no longer fit a tablet */}
            <NavItems className="hidden lg:flex" />
            <div className="hidden lg:flex items-center gap-3">
                <LocaleSwitcher />
                <SignedIn>
                    <UserButton appearance={userButtonReach} />
                </SignedIn>
                <SignedOut>
                    <div className="flex items-center gap-1">
                        <Link href="/sign-in" className={`${signInLink} px-3 text-sm`}>
                            {t("signIn")}
                        </Link>
                        <Button asChild size="sm" className="h-9 px-4 font-semibold">
                            <Link href="/sign-up">{t("signUp")}</Link>
                        </Button>
                    </div>
                </SignedOut>
            </div>

            {/* Mobile Navigation */}
            <div className="flex lg:hidden items-center gap-2">
                <LocaleSwitcher />
                <SignedIn>
                    <UserButton appearance={userButtonReach} />
                </SignedIn>
                <SignedOut>
                    <div className="flex items-center gap-1">
                        <Link
                            href="/sign-in"
                            className={`${signInLink} px-1.5 text-xs ${REACH} after:inset-x-0 after:-inset-y-2`}
                        >
                            {t("signIn")}
                        </Link>
                        <Button asChild size="sm" className={`text-xs px-2 font-semibold ${REACH} after:inset-x-0 after:-inset-y-2`}>
                            <Link href="/sign-up">{t("signUp")}</Link>
                        </Button>
                    </div>
                </SignedOut>
                {/* Its reach stops where the avatar's begins, and runs on to the screen's edge. */}
                <HeaderMenu
                    label={t("menu")}
                    buttonClassName={`ml-2 flex ${REACH} after:-inset-y-3 after:-left-2 after:-right-4`}
                    panelClassName="w-48"
                    button={() => <MenuIcon className="w-5 h-5" />}
                >
                    {(close) =>
                        filteredLinks.map((navLink) => (
                            <Link
                                key={navLink.key}
                                href={navLink.route}
                                data-menu-entry
                                onClick={close}
                                className={headerMenuEntry}
                            >
                                {t(navLink.key)}
                            </Link>
                        ))
                    }
                </HeaderMenu>
            </div>
        </div>
    );
};

export default Header;
