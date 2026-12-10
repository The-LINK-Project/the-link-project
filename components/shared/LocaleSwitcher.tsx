'use client';

import { usePathname, useRouter } from '@/i18n/navigation';
import { useLocale } from 'next-intl';
import { buttonVariants } from '@/components/ui/button';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { HeaderMenu, headerMenuEntry } from './HeaderMenu';

const LOCALES = [
    { value: 'en', label: 'EN' },
    { value: 'bn', label: 'BN' },
    { value: 'ta', label: 'TA' },
    { value: 'bu', label: 'BU' },
    { value: 'fi', label: 'FI' },
    { value: 'in', label: 'IN' },
];

export default function LocaleSwitcher() {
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

    const currentLabel =
        LOCALES.find((item) => item.value === locale)?.label ?? locale.toUpperCase();

    return (
        <HeaderMenu
            label={`Language: ${currentLabel}`}
            // Reaches past its edges to a thumb-sized 44px (see Header).
            buttonClassName={buttonVariants({
                variant: 'outline',
                size: 'sm',
                className:
                    "relative px-2 py-1 text-xs sm:text-sm gap-1 rounded-md border-gray-300/80 after:absolute after:-inset-x-1.5 after:-inset-y-2 after:content-['']",
            })}
            panelClassName="w-20 rounded-md border-gray-300/80"
            button={(open) => (
                <>
                    {currentLabel}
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
                        aria-current={item.value === locale ? 'true' : undefined}
                        onClick={() => {
                            close();
                            switchLocale(item.value);
                        }}
                        className={headerMenuEntry}
                    >
                        {item.label}
                    </button>
                ))
            }
        </HeaderMenu>
    );
}