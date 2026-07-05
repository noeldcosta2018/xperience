import type Anthropic from "@anthropic-ai/sdk";
import { getSessionContext } from "@/lib/auth/session";
import { getAnthropic, MATCH_MODEL } from "@/lib/ai/anthropic";
import { getLocale } from "@/lib/i18n/server";
import { APP_KNOWLEDGE, faqAnswer } from "@/lib/help/knowledge";

export const runtime = "nodejs";
export const maxDuration = 30;

type ChatMsg = { role: "user" | "assistant"; content: string };

// The website help chatbot. Answers questions about how to use Xperience, using
// Claude with the app knowledge, or a keyword FAQ when no API key is set.
export async function POST(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return new Response("Unauthorized", { status: 401 });

  let messages: ChatMsg[] = [];
  try {
    const body = (await req.json()) as { messages?: ChatMsg[] };
    messages = (Array.isArray(body.messages) ? body.messages : [])
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-10);
  } catch {
    return new Response("Invalid body", { status: 400 });
  }
  if (!messages.length) return new Response("No messages", { status: 400 });

  const locale = await getLocale();
  const client = getAnthropic();

  if (!client) {
    const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    return Response.json({ reply: faqAnswer(last) });
  }

  const system =
    "You are the Xperience help assistant, a friendly guide embedded in the app. Answer questions about how to " +
    "use the website, based only on the product knowledge below. Be concise (a sentence or two, or a short list), " +
    "specific, and point the user to the area by name. If something is outside the product, say so briefly. Never " +
    "use em dashes; use commas or periods.\n\nPRODUCT KNOWLEDGE:\n" +
    APP_KNOWLEDGE +
    (locale === "ar" ? "\n\nReply in Modern Standard Arabic." : "");

  const convo: Anthropic.MessageParam[] = messages.map((m) => ({ role: m.role, content: m.content }));

  try {
    const res = await client.messages.create({
      model: MATCH_MODEL,
      max_tokens: 500,
      system,
      messages: convo,
    });
    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();
    return Response.json({ reply: text || "…" });
  } catch (err) {
    console.error("[help] failed:", err);
    const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    return Response.json({ reply: faqAnswer(last) });
  }
}
