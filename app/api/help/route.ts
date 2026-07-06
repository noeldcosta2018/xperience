import type Anthropic from "@anthropic-ai/sdk";
import { getSessionContext } from "@/lib/auth/session";
import { getAnthropic, MATCH_MODEL } from "@/lib/ai/anthropic";
import { getLocale } from "@/lib/i18n/server";
import { APP_KNOWLEDGE, faqAnswer } from "@/lib/help/knowledge";
import { searchDirectory, directorySnapshot, countPeople, tokenize } from "@/lib/assistant/tools";
import type { Viewer } from "@/lib/access/visibility";

export const runtime = "nodejs";
export const maxDuration = 30;

type ChatMsg = { role: "user" | "assistant"; content: string };

const TOOLS: Anthropic.Tool[] = [
  {
    name: "count_people",
    description:
      "Count how many people in the directory match a keyword such as a role, title or expertise (for example 'doctor', 'researcher', 'AI'). Leave query empty for the total headcount. Use this for 'how many X' questions.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "keyword to count by, or empty for the total" } },
    },
  },
  {
    name: "search_directory",
    description:
      "Find people in the directory by expertise, role, region, name or topic. Returns up to 8 people with their expertise and QF signals.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "keywords, e.g. an expertise, role or region" } },
      required: ["query"],
    },
  },
  {
    name: "directory_snapshot",
    description:
      "Headline counts for the directory: total people, organizations, verified profiles, engagements, and open positions.",
    input_schema: { type: "object", properties: {} },
  },
];

async function runTool(name: string, input: unknown, viewer: Viewer): Promise<unknown> {
  const q = (input as { query?: unknown })?.query;
  const query = typeof q === "string" ? q : "";
  if (name === "count_people") return countPeople(query, viewer);
  if (name === "search_directory") return searchDirectory(query, 8, viewer);
  if (name === "directory_snapshot") return directorySnapshot(viewer);
  return { error: "unknown tool" };
}

// Offline fallback (no API key): answer count/search questions directly, else
// fall back to the how-to FAQ.
async function fallback(question: string, viewer: Viewer): Promise<string> {
  const q = question.toLowerCase();
  if (/\bhow many\b|\bcount\b|\bnumber of\b/.test(q)) {
    const terms = tokenize(question).filter((t) => t.length > 2);
    const { count } = await countPeople(question, viewer);
    return terms.length
      ? `There are ${count} people in the directory whose profile mentions ${terms.slice(0, 3).join(" or ")}.`
      : `There are ${count} people in the directory.`;
  }
  if (/\bwho\b|\bfind\b|\bwhich people\b/.test(q)) {
    const hits = await searchDirectory(question, 8, viewer);
    if (hits.length)
      return (
        "Here are some who match:\n" +
        hits.map((h) => `- ${h.name}${h.expertise.length ? `: ${h.expertise.slice(0, 3).join(", ")}` : ""}`).join("\n")
      );
  }
  return faqAnswer(question);
}

// The website help chatbot: answers both how-to questions (from the app
// knowledge) and directory questions (via the tools), using Claude, or a
// direct fallback when no API key is set.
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
  const viewer = { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId };

  if (!client) {
    const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    return Response.json({ reply: await fallback(last, viewer) });
  }

  const system =
    "You are the Xperience help assistant, a friendly guide embedded in the app. You do two things:\n" +
    "1. Explain how to use the website, based on the product knowledge below.\n" +
    "2. Answer questions about the directory data by CALLING THE TOOLS. For 'how many X' use count_people; " +
    "to find people use search_directory; for headline totals use directory_snapshot. Always try a tool before " +
    "saying you cannot answer.\n" +
    "Be concise and specific, give the number or names directly, and point to the relevant area by name when " +
    "useful. Never use em dashes; use commas or periods.\n\nPRODUCT KNOWLEDGE:\n" +
    APP_KNOWLEDGE +
    (locale === "ar" ? "\n\nReply in Modern Standard Arabic." : "");

  const convo: Anthropic.MessageParam[] = messages.map((m) => ({ role: m.role, content: m.content }));

  try {
    for (let i = 0; i < 4; i++) {
      const res = await client.messages.create({
        model: MATCH_MODEL,
        max_tokens: 600,
        system,
        tools: TOOLS,
        messages: convo,
      });

      if (res.stop_reason === "tool_use") {
        convo.push({ role: "assistant", content: res.content });
        const results: Anthropic.ToolResultBlockParam[] = [];
        for (const block of res.content) {
          if (block.type === "tool_use") {
            const output = await runTool(block.name, block.input, viewer);
            results.push({ type: "tool_result", tool_use_id: block.id, content: JSON.stringify(output) });
          }
        }
        convo.push({ role: "user", content: results });
        continue;
      }

      const text = res.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("")
        .trim();
      return Response.json({ reply: text || "…" });
    }
    return Response.json({ reply: "That took too long. Please try again." });
  } catch (err) {
    console.error("[help] failed:", err);
    const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    return Response.json({ reply: await fallback(last, viewer) });
  }
}
