import type Anthropic from "@anthropic-ai/sdk";
import { getSessionContext } from "@/lib/auth/session";
import { getAnthropic, MATCH_MODEL } from "@/lib/ai/anthropic";
import { getLocale } from "@/lib/i18n/server";
import { searchDirectory, directorySnapshot, type DirectoryHit } from "@/lib/assistant/tools";
import type { Viewer } from "@/lib/access/visibility";

export const runtime = "nodejs";
export const maxDuration = 60;

type ChatMsg = { role: "user" | "assistant"; content: string };

const TOOLS: Anthropic.Tool[] = [
  {
    name: "search_directory",
    description:
      "Search the QF talent directory for people by expertise, region, name or topic. Returns up to 8 people with their expertise and QF signals.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "keywords, e.g. an expertise, region or topic" } },
      required: ["query"],
    },
  },
  {
    name: "directory_snapshot",
    description:
      "Get headline counts for the directory: people, organizations, verified profiles, engagements, open positions.",
    input_schema: { type: "object", properties: {} },
  },
];

async function runTool(name: string, input: unknown, viewer: Viewer): Promise<unknown> {
  const q = (input as { query?: unknown })?.query;
  if (name === "search_directory") return searchDirectory(typeof q === "string" ? q : "", 8, viewer);
  if (name === "directory_snapshot") return directorySnapshot(viewer);
  return { error: "unknown tool" };
}

// The conversational assistant (F.1). Claude answers over the directory using
// tools; falls back to a keyword search when no API key is configured.
export async function POST(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return new Response("Unauthorized", { status: 401 });

  let messages: ChatMsg[] = [];
  try {
    const body = (await req.json()) as { messages?: ChatMsg[] };
    messages = (Array.isArray(body.messages) ? body.messages : [])
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-12);
  } catch {
    return new Response("Invalid body", { status: 400 });
  }
  if (!messages.length) return new Response("No messages", { status: 400 });

  const locale = await getLocale();
  const client = getAnthropic();
  const viewer = { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId };

  // People surfaced by the search tool this turn, deduped, to render as cards.
  const found = new Map<string, DirectoryHit>();
  const collect = (out: unknown) => {
    if (Array.isArray(out)) {
      for (const h of out as DirectoryHit[]) if (h && h.id && !found.has(h.id)) found.set(h.id, h);
    }
  };
  const people = () => [...found.values()].slice(0, 6);

  // Fallback: keyword search on the last user message.
  if (!client) {
    const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const hits = await searchDirectory(last, 8, viewer);
    collect(hits);
    const reply = hits.length
      ? `Found ${hits.length} ${hits.length === 1 ? "person" : "people"} in the directory. The closest matches are below.`
      : "I could not find a match in the directory. Try naming an expertise, region, or topic.";
    return Response.json({ reply, people: people() });
  }

  const system =
    "You are the Xperience assistant for Qatar Foundation staff, working over the shared talent directory. " +
    "Use the tools to answer. The people you find are ALSO shown to the user as linked cards beneath your " +
    "message, so do not print a numbered roster or repeat each person's full details. Instead:\n" +
    "- Open with a direct one-sentence answer.\n" +
    "- Then add at most 2 or 3 short lines of genuine insight that help the reader act: who to approach first " +
    "and why (for example, a validated profile that is open to engage), any notable concentration or gap, or a " +
    "sensible next step.\n" +
    "- Reference people by name sparingly; the cards carry the roster and links.\n" +
    "- No filler, no restating the question, no closing pleasantries. If nothing matches, say so and suggest a " +
    "sharper query. Never use em dashes; use commas or periods. Do not use or infer demographic attributes." +
    (locale === "ar" ? " Reply in Modern Standard Arabic." : "");

  const convo: Anthropic.MessageParam[] = messages.map((m) => ({ role: m.role, content: m.content }));

  try {
    for (let i = 0; i < 4; i++) {
      const res = await client.messages.create({
        model: MATCH_MODEL,
        max_tokens: 700,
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
            if (block.name === "search_directory") collect(output);
            results.push({
              type: "tool_result",
              tool_use_id: block.id,
              content: JSON.stringify(output),
            });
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
      return Response.json({ reply: text || "…", people: people() });
    }
    return Response.json({ reply: "The assistant took too long to answer. Please try again.", people: people() });
  } catch (err) {
    console.error("[assistant] failed:", err);
    return Response.json({ reply: "The assistant could not answer just now. Please try again.", people: [] });
  }
}
