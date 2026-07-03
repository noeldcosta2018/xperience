import { getAnthropic, MATCH_MODEL } from "@/lib/ai/anthropic";

export type ThemeSummaryInput = {
  name: string;
  peopleCount: number;
  orgCount: number;
  interactions: number;
  localCount: number;
  intlCount: number;
  topExpertise: string[];
  sampleRoles: string[];
};

// Streams a short executive read on a theme's talent landscape (live from
// Claude, or the whole fallback at once).
export async function* streamThemeSummary(
  input: ThemeSummaryInput,
  locale: "en" | "ar" = "en",
): AsyncGenerator<string> {
  const client = getAnthropic();
  if (!client) {
    yield fallback(input);
    return;
  }

  const system =
    "You brief Qatar Foundation leadership on a strategic theme's talent landscape. In 3 or 4 short " +
    "sentences, summarise the depth and shape of the talent behind this theme: how many experts, where " +
    "expertise concentrates, the local vs international mix, and the level of QF engagement. Confident and " +
    "specific, no fluff, no headings, no bullet points. Never use em dashes; use commas or periods. Do not " +
    "use or infer demographic attributes." +
    (locale === "ar" ? " Write in Modern Standard Arabic." : "");

  const user =
    `THEME: ${input.name}\n` +
    `- Experts tagged: ${input.peopleCount}\n` +
    `- Organizations tagged: ${input.orgCount}\n` +
    `- QF engagements: ${input.interactions}\n` +
    `- Local experts: ${input.localCount}, international: ${input.intlCount}\n` +
    `- Top expertise: ${input.topExpertise.join(", ")}\n` +
    `- Sample roles: ${input.sampleRoles.join("; ")}`;

  const stream = client.messages.stream({
    model: MATCH_MODEL,
    max_tokens: 400,
    system,
    messages: [{ role: "user", content: user }],
  });
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield event.delta.text;
    }
  }
}

function fallback(i: ThemeSummaryInput): string {
  const exp = i.topExpertise.slice(0, 3).join(", ");
  const skew = i.localCount >= i.intlCount ? "local" : "international";
  return (
    `Qatar Foundation's ${i.name} theme is backed by ${i.peopleCount} experts and ${i.orgCount} organizations, ` +
    `concentrated in ${exp || "a range of disciplines"}. Coverage skews ${skew}, with ${i.interactions} ` +
    `recorded QF engagements to date.`
  );
}
