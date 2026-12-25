import React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

/**
 * Credibility line shown above the hero wordmark — celebrates the Young
 * Aurora Award win. Renders the Young Aurora mark alongside the award copy in
 * a flat, editorial treatment (no pill) to match the landing redesign.
 */
const AwardBadge = () => {
    const t = useTranslations("herosection");

    return (
        <div className="inline-flex items-center gap-2 sm:gap-2.5">
            <Image
                src="/assets/young-aurora-icon.png"
                alt="Young Aurora"
                width={32}
                height={32}
                className="size-[22px] sm:size-[26px] object-contain"
            />
            <span className="text-balance text-[13.5px] font-semibold text-[#8a5f00] sm:text-[15px]">
                {t("award")}
            </span>
        </div>
    );
};

export default AwardBadge;
