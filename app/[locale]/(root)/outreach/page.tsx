import { use, type CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { outreachPhotos, outreachPhotoSrc } from "@/constants/outreach";
import { OutreachLightbox } from "@/components/outreach/OutreachLightbox";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "outreach" });
    return { title: `${t("metaTitle")} | The LINK Project`, description: t("description") };
}

// Just the photos, on the green (globals.css colours the header to match).
// They sit in rows that each fill the width: every photo starts at the row
// height (--row) at its own shape, as many as fit go on a row, and the row
// then grows to the width, each photo in proportion to its shape, so a row's
// photos stay the same height. --row sets how many fit: about five a row on
// a laptop, two or three on a phone.
// How wide a photo shows, for the browser to pick the smallest file that's
// still sharp. A tile is the row height (--row, below) times the photo's
// shape, stretched a little to fill its row, so each photo gets its own
// answer rather than one guess for all: a portrait tile is a third as wide as
// a landscape one. Phones stretch rows the most, as fewer photos fit a row.
const ROW_HEIGHTS: [minWidth: number, rowPx: number][] = [
    [1280, 170],
    [1024, 150],
    [768, 140],
    [640, 130],
];

function photoSizes(shape: number) {
    const px = (row: number, stretch: number) => `${Math.ceil(row * shape * stretch)}px`;
    return [
        ...ROW_HEIGHTS.map(([min, row]) => `(min-width: ${min}px) ${px(row, 1.15)}`),
        px(90, 1.35),
    ].join(", ");
}

export default function OutreachPage({ params }: { params: Promise<{ locale: string }> }) {
    // Tells next-intl the locale up front, so the page can be built ahead of
    // time and served from the CDN instead of rendered on every request
    const { locale } = use(params);
    setRequestLocale(locale);
    const t = useTranslations("outreach");

    return (
        <div
            data-gallery-page
            className="gallery-wall relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip"
        >
            <h1 className="sr-only">{t("metaTitle")}</h1>
            <div className="container mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-8 sm:pt-10 lg:px-12 lg:pb-28">
                {/* Each photo is a button: pressing it opens the big view
                    (OutreachLightbox), which finds the tiles by data-photo */}
                <div
                    data-outreach-wall
                    className="og-wall flex flex-wrap gap-2 [--row:90px] sm:gap-3 sm:[--row:130px] md:[--row:140px] lg:gap-4 lg:[--row:150px] xl:[--row:170px]"
                >
                    {outreachPhotos.map((photo, index) => {
                        const shape = photo.width / photo.height;
                        return (
                            <button
                                key={photo.id}
                                type="button"
                                data-photo={index}
                                className="og-tile"
                                style={
                                    {
                                        flexGrow: shape,
                                        flexBasis: `calc(var(--row) * ${shape.toFixed(4)})`,
                                        "--i": index,
                                    } as CSSProperties
                                }
                            >
                                <span className="og-frame">
                                    <Image
                                        src={outreachPhotoSrc(photo)}
                                        alt={t(`photos.${photo.id}`)}
                                        width={photo.width}
                                        height={photo.height}
                                        placeholder="blur"
                                        blurDataURL={photo.blurDataURL}
                                        priority={index < 5}
                                        sizes={photoSizes(shape)}
                                        className="h-auto w-full"
                                    />
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
            <OutreachLightbox
                photos={outreachPhotos.map((photo) => ({
                    id: photo.id,
                    src: outreachPhotoSrc(photo),
                    width: photo.width,
                    height: photo.height,
                    alt: t(`photos.${photo.id}`),
                }))}
                labels={{ close: t("close"), previous: t("previous"), next: t("next") }}
            />
        </div>
    );
}
