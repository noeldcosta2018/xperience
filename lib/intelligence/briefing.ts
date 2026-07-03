import { getAnthropic, MATCH_MODEL } from "@/lib/ai/anthropic";

export type BriefingInput = {
  name: string;
  headline: string;
  region: string | null;
  skills: string[];
  bio: string;
  publications: string[];
  publicationCount: number;
  engagementCount: number;
};

// Streams a short executive briefing on why this person fits the stated need.
// Yields text chunks (live from Claude, or the whole fallback at once).
export async function* streamBriefing(
  query: string,
  person: BriefingInput,
  locale: "en" | "ar" = "en",
): AsyncGenerator<string> {
  const client = getAnthropic();
  if (!client) {
    yield fallbackBriefing(person);
    return;
  }

  const system =
    "You brief Qatar Foundation leadership. Return 3 or 4 short bullet points on why this expert fits the " +
    "stated need and what they would bring. Put each bullet on its own line starting with '- ', one specific " +
    "sentence grounded in their expertise and record. No heading, no intro, no closing line. Confident, no " +
    "fluff. Never use em dashes; use commas or periods instead. Do not use or infer demographic attributes." +
    (locale === "ar" ? " Write the briefing in Modern Standard Arabic." : "");

  const user =
    `NEED: ${query}\n\n` +
    `EXPERT:\n` +
    `- Name: ${person.name}\n` +
    `- Current role: ${person.headline}\n` +
    (person.region ? `- Based in: ${person.region}\n` : "") +
    `- Skills: ${person.skills.join(", ")}\n` +
    `- Publications: ${person.publicationCount} total` +
    (person.publications.length ? ` (e.g. ${person.publications.slice(0, 3).join("; ")})` : "") +
    `\n- QF engagements: ${person.engagementCount}\n` +
    (person.bio ? `- Bio: ${person.bio}\n` : "");

  const stream = client.messages.stream({
    model: MATCH_MODEL,
    max_tokens: 350,
    system,
    messages: [{ role: "user", content: user }],
  });

  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield event.delta.text;
    }
  }
}

function fallbackBriefing(p: BriefingInput): string {
  const top = p.skills.slice(0, 3).join(", ");
  const lines = [
    `- ${p.headline || "Senior specialist"} with directly relevant expertise in ${top}.`,
    `- ${p.publicationCount} publications and ${p.engagementCount} QF engagements evidence a strong, applied track record.`,
    `- Well positioned to move quickly from assessment into delivery on this need.`,
  ];
  return lines.join("\n");
}
