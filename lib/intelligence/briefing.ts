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
): AsyncGenerator<string> {
  const client = getAnthropic();
  if (!client) {
    yield fallbackBriefing(person);
    return;
  }

  const system =
    "You brief Qatar Foundation leadership. In 2-3 tight sentences, explain why this expert fits the stated " +
    "need and what they'd bring. Be specific and grounded in their expertise and record; confident, no fluff, " +
    "no greeting, no bullet points. Do not use or infer demographic attributes.";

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
  const role = p.headline || "a senior specialist";
  return (
    `${p.name} is ${/^[aeiou]/i.test(role) ? "an" : "a"} ${role} whose work spans ${top}. ` +
    `With ${p.publicationCount} publications and ${p.engagementCount} QF engagements, ` +
    `they bring directly relevant, well-evidenced expertise to this need.`
  );
}
