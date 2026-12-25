"use client";
import { useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import { useTranslations } from "next-intl";

const FIELD =
    "w-full rounded-lg border border-hairline bg-surface p-3 outline-none transition-colors focus:border-primary";
const LABEL = "mb-1.5 block text-sm font-semibold text-ink";

// The only part of the contact page that needs the browser: the emailjs SDK
// and form handling live here so the page shell stays a server component
export default function ContactForm() {
    const form = useRef<HTMLFormElement>(null);
    // Set at once, unlike state, so a quick second press can't send it twice
    const sending = useRef(false);
    const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
    const t = useTranslations("contactUs");

    const sendEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.current || sending.current) return;
        sending.current = true;
        setStatus("sending");

        try {
            await emailjs.sendForm(
                process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!,
                process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!,
                form.current,
                process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY!,
            );
            form.current?.reset();
            setStatus("sent");
        } catch (error) {
            console.error(error);
            setStatus("failed");
        } finally {
            sending.current = false;
        }
    };

    return (
        <form ref={form} onSubmit={sendEmail} className="space-y-4">
            <div>
                <label htmlFor="contact-name" className={LABEL}>
                    {t("placeholderName")}
                </label>
                <input
                    id="contact-name"
                    type="text"
                    name="user_name"
                    autoComplete="name"
                    required
                    className={FIELD}
                />
            </div>
            <div>
                <label htmlFor="contact-email" className={LABEL}>
                    {t("placeholderEmail")}
                </label>
                <input
                    id="contact-email"
                    type="email"
                    name="user_email"
                    autoComplete="email"
                    required
                    className={FIELD}
                />
            </div>
            <div>
                <label htmlFor="contact-message" className={LABEL}>
                    {t("placeholderMessage")}
                </label>
                <textarea id="contact-message" name="message" required rows={6} className={FIELD} />
            </div>
            <button
                type="submit"
                disabled={status === "sending"}
                className="cursor-pointer rounded-lg bg-ink px-7 py-3 font-semibold text-white transition-transform duration-500 hover:scale-105 hover:bg-ink-deep disabled:pointer-events-none disabled:opacity-60"
            >
                {status === "sending" ? t("sending") : t("submitButton")}
            </button>
            {/* Always there, so a screen reader notices when it fills */}
            <p
                role="status"
                className={status === "failed" ? "font-semibold text-red-700" : "font-semibold text-ink"}
            >
                {status === "sent" || status === "failed" ? t(status) : null}
            </p>
        </form>
    );
}
