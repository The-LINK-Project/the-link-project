'use client';

import { usePathname, useRouter } from '@/i18n/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { LANGUAGE_TAGS, routing } from '@/i18n/routing';
import { FIRST_LANGUAGE_LABELS } from '@/lib/lessons/languages';
import { buttonVariants } from '@/components/ui/button';
import { ChevronDown, ChevronUp, Languages } from 'lucide-react';
import { HeaderMenu, headerMenuEntry } from './HeaderMenu';

// Each language by its own name, so people can find theirs whatever language
// the page is in. `lang` gives a screen reader the right voice for it.
const LOCALES = routing.locales.map((value) => ({
    value,
    name: FIRST_LANGUAGE_LABELS[value],
    lang: LANGUAGE_TAGS[value],
}));

export default function LocaleSwitcher() {
    const t = useTranslations('nav');
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();

    const switchLocale = (newLocale: string) => {
        if (newLocale !== locale) {
            // The query is part of the page: a talk opened for one run's words
            // (?words=…) must stay that talk in the other language.
            router.replace(`${pathname}${window.location.search}`, { locale: newLocale });
            router.refresh();
        }
    };

    const current = LOCALES.find((item) => item.value === locale) ?? LOCALES[0];

    return (
        <HeaderMenu
            label={t('language', { name: current.name })}
            // Reaches past its edges to a thumb-sized 44px (see Header).
            buttonClassName={buttonVariants({
                variant: 'outline',
                size: 'sm',
                className:
                    "relative px-2 py-1 text-xs sm:text-sm gap-1 rounded-md border-gray-300/80 after:absolute after:-inset-x-1.5 after:-inset-y-2 after:content-['']",
            })}
            panelClassName="left-0 right-auto w-44 sm:left-auto sm:right-0 rounded-md border-gray-300/80"
            button={(open) => (
                <>
                    <Languages aria-hidden className="h-4 w-4" />
                    {/* The name only where the header has room for it */}
                    <span className="hidden sm:inline lg:hidden">{current.name}</span>
                    {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </>
            )}
        >
            {(close) =>
                LOCALES.map((item) => (
                    <button
                        key={item.value}
                        type="button"
                        data-menu-entry
                        lang={item.lang}
                        aria-current={item.value === locale ? 'true' : undefined}
                        onClick={() => {
                            close();
                            switchLocale(item.value);
                        }}
                        className={headerMenuEntry}
                    >
                        {item.name}
                    </button>
                ))
            }
        </HeaderMenu>
    );
}
