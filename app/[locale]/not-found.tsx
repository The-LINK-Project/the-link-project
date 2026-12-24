import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
    const t = useTranslations("notFound");

    return (
        <div className="min-h-screen flex items-center justify-center px-4">
            <div className="max-w-xl w-full bg-white rounded-3xl shadow-lg border-5 border-red-400 p-10 text-center">
                <h1 className="text-7xl font-extrabold mb-4 text-red-400">404</h1>
                <h2 className="text-3xl font-bold mb-4 text-gray-900 [&:lang(my)]:leading-[1.4]">{t("title")}</h2>
                <p className="text-gray-600 mb-8 text-lg">{t("body")}</p>
                <Button
                    asChild
                    className="px-6 py-3 rounded-full font-semibold shadow-lg hover:shadow-xl transition duration-300 cursor-pointer bg-red-400 hover:bg-red-500 text-white"
                >
                    <Link href="/">{t("back")}</Link>
                </Button>
            </div>
        </div>
    );
}
