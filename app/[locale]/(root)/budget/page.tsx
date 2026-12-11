import { use } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import BudgetPlanner from "@/components/budget/BudgetPlanner";

// The Cost Planner, for the team, teachers and funders. Public but unlinked:
// nothing on the site points here, and search engines are asked to leave it out.
// English only in every locale, since its readers plan in English.
export const metadata: Metadata = {
    title: "Cost Planner | The LINK Project",
    description: "What it costs to run LINK, and how far the Young Aurora grant goes.",
    robots: { index: false, follow: false },
};

export default function BudgetPage({ params }: { params: Promise<{ locale: string }> }) {
    // Lets the page be built ahead of time and served from the CDN.
    const { locale } = use(params);
    setRequestLocale(locale);
    return <BudgetPlanner />;
}
