import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { pcmToWav } from "@/lib/speaking/audio";
import { createGeminiTutor, speechChunks } from "@/lib/speaking/gemini";

const samples = Buffer.from([1, 0, 2, 0, 3, 0, 4, 0]);

/** A Gemini speech response carrying this audio. */
function answer(data: Buffer, mimeType: string) {
    return new Response(
        JSON.stringify({
            candidates: [{ content: { parts: [{ inlineData: { mimeType, data: data.toString("base64") } }] } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
    );
}

function tutorWith(...responses: (() => Response)[]) {
    const calls: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
        calls.push(url);
        const next = responses.shift();
        if (!next) throw new Error("Unexpected request");
        return next();
    });
    const tutor = createGeminiTutor({
        apiKey: "test-key",
        tutorModels: ["text-model"],
        speechModels: ["new-voice", "old-voice"],
    });
    return { tutor, calls };
}

afterEach(() => {
    vi.stubGlobal("fetch", () => {
        throw new Error("Tests may not make network requests");
    });
});

describe("tutor speech", () => {
    it("reads the WAV file the 3.8 voices return", async () => {
        const { tutor } = tutorWith(() => answer(pcmToWav(samples, 24_000), "audio/wav"));
        const wav = await tutor.speak({ text: "Hello.", language: "hi" }, 10_000);
        // Rewrapped once, not a header inside a header
        expect(wav).toEqual(pcmToWav(samples, 24_000));
    });

    it("still wraps the bare PCM older voices return", async () => {
        const { tutor } = tutorWith(() => answer(samples, "audio/L16;codec=pcm;rate=24000"));
        const wav = await tutor.speak({ text: "Hello.", language: "hi" }, 10_000);
        expect(wav).toEqual(pcmToWav(samples, 24_000));
    });

    it("sends the 3.8 voices the reply bare and the older ones under the read-aloud instruction", async () => {
        const sent: Record<string, string> = {};
        const respond = async (url: string, init: RequestInit) => {
            const model = url.split("/").pop()!.split(":")[0];
            sent[model] = JSON.parse(String(init.body)).contents[0].parts[0].text;
            if (model.startsWith("gemini-3.8")) {
                return new Response(JSON.stringify({ error: { message: "quota" } }), { status: 429 });
            }
            return answer(samples, "audio/L16;codec=pcm;rate=24000");
        };
        vi.stubGlobal("fetch", respond);
        const tutor = createGeminiTutor({
            apiKey: "test-key",
            tutorModels: ["text-model"],
            speechModels: ["gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview"],
        });
        await tutor.speak({ text: "Hello.", language: "hi" }, 10_000);
        // One 3.8 voice read the instruction out loud before the reply
        expect(sent["gemini-3.8-flash-lite-tts"]).toBe("Hello.");
        expect(sent["gemini-3.1-flash-tts-preview"]).toMatch(/^Read the text aloud[\s\S]*TRANSCRIPT:\nHello\.$/);
    });

    it("moves to the next voice when the first is out of quota", async () => {
        const { tutor, calls } = tutorWith(
            () => new Response(JSON.stringify({ error: { message: "quota" } }), { status: 429 }),
            () => answer(samples, "audio/L16;codec=pcm;rate=24000"),
        );
        const wav = await tutor.speak({ text: "Hello.", language: "hi" }, 10_000);
        expect(wav).toEqual(pcmToWav(samples, 24_000));
        expect(calls.map((url) => url.split("/").pop())).toEqual([
            "new-voice:generateContent",
            "old-voice:generateContent",
        ]);
    });
});

// The same cases as the app's speech-quota.test.ts: this file is copied from its API
describe("splitting a reply into pieces to voice at once", () => {
    const spoken = (text: string) => text.replace(/\s+/g, "");
    const six = (sentence: (i: number) => string) => Array.from({ length: 6 }, (_, i) => sentence(i));

    it("splits Burmese, Chinese and Thai, which put no space after a sentence", () => {
        const burmese = six((i) => `${"မင်္ဂလာပါ".repeat(8)}${i}။`);
        const chinese = six((i) => `${"你好请问去裕廊东的站台在哪里".repeat(4)}${i}。`);
        const thai = six((i) => `${"สวัสดีครับคุณจะไปที่ไหน".repeat(3)}${i}ค่ะ`);
        for (const text of [burmese.join(" "), burmese.join(""), chinese.join(""), thai.join(" ")]) {
            const chunks = speechChunks(text);
            expect(chunks).toHaveLength(3);
            expect(spoken(chunks.join(""))).toBe(spoken(text));
        }
    });

    it("voices an English place name inside Thai whole", () => {
        const clause = "คุณต้องการไป Jurong East ใช่ไหมครับ ช่วยบอกหน่อยได้ไหมว่าจะไปทางไหนดีครับผม";
        const chunks = speechChunks(six(() => clause).join(" "));
        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) expect(chunk).not.toMatch(/Jurong$|^East/);
    });

    it("never makes a piece of punctuation alone", () => {
        const long = "你好请问去裕廊东的站台在哪里".repeat(5);
        for (const text of [`${long}真的吗？！${long}。`, `？${long}。`, `${long}！！！`]) {
            for (const chunk of speechChunks(text)) expect(chunk).toMatch(/[\p{L}\p{N}]/u);
        }
    });

    it("still splits Bengali, Hindi and English, and keeps prices whole", () => {
        expect(speechChunks(six(() => `${"আপনি কোন প্ল্যাটফর্মে যাবেন ".repeat(3)}।`).join(" "))).toHaveLength(3);
        const english =
            "The fare to Jurong East is $1.20 today, so please top up your card first. " +
            "Tap your card at the gate, then go down to platform B and wait there for me. " +
            "The train comes every 3.5 minutes, so you will not wait long at all, my friend.";
        const chunks = speechChunks(english);
        expect(chunks).toHaveLength(3);
        expect(chunks.join(" ")).toBe(english);
    });
});

it("a voice that fails early leaves no timer behind to start another early", async () => {
    const started: { model: string; at: number }[] = [];
    const later = (response: () => Response, ms: number) =>
        new Promise<Response>((resolve) => setTimeout(() => resolve(response()), ms));
    vi.stubGlobal("fetch", (url: string) => {
        const model = url.split("/").pop()!.split(":")[0];
        started.push({ model, at: Date.now() });
        if (model === "v-fails") {
            return later(() => new Response(JSON.stringify({ error: { message: "quota" } }), { status: 429 }), 60);
        }
        if (model === "v-slow") return later(() => answer(samples, "audio/L16;codec=pcm;rate=24000"), 150);
        return new Promise<Response>(() => undefined);
    });
    const tutor = createGeminiTutor({
        apiKey: "test-key",
        tutorModels: ["text-model"],
        speechModels: ["v-fails", "v-slow", "v-third", "v-fourth"],
        hedgeAfterMs: 100,
    });
    expect(await tutor.speak({ text: "नमस्ते।", language: "hi" }, 10_000)).toEqual(pcmToWav(samples, 24_000));
    expect(started.map((call) => call.model)).toEqual(["v-fails", "v-slow", "v-third"]);
    expect(started[2].at - started[1].at).toBeGreaterThanOrEqual(90);
});
