import { getAnthropic, MATCH_MODEL } from "@/lib/ai/anthropic";
import type { OperationalAnalytics } from "@/lib/insights/queries";

// Streams a leadership-facing read on the directory: what the numbers mean and
// where to act. Bullet points, live from Claude, or the fallback at once.
export async function* streamExecutiveBriefing(
  a: OperationalAnalytics,
  locale: "en" | "ar" = "en",
): AsyncGenerator<string> {
  const client = getAnthropic();
  if (!client) {
    yield fallback(a);
    return;
  }

  const system =
    "You brief the Chair and Executive Director of Qatar Foundation on the state of its external relationship " +
    "capital. Given the operational figures, write 4 to 6 short bullet points: the scale and health of the " +
    "directory, where engagement and expertise concentrate, the succession pipeline, and the one or two things " +
    "leadership should act on. Each bullet starts with '- '. Decisive and specific, no headings, no preamble. " +
    "Never use em dashes; use commas or periods. Do not use or infer demographic attributes." +
    (locale === "ar" ? " Write in Modern Standard Arabic." : "");

  const user =
    `DIRECTORY: ${a.directory.people} people, ${a.directory.organizations} organizations, ` +
    `${a.directory.verified} verified (${a.directory.verifiedPct}%), ${a.directory.openToEngage} open to engage.\n` +
    `ENGAGEMENT: ${a.engagement.total} QF engagements recorded. By type: ` +
    `${a.engagement.byType.map((t) => `${t.name} ${t.count}`).join(", ") || "none"}.\n` +
    `COVERAGE: ${a.coverage.local} local, ${a.coverage.international} international. ` +
    `Top themes: ${a.coverage.topThemes.map((t) => t.name).join(", ") || "none"}. ` +
    `Top expertise: ${a.coverage.topExpertise.slice(0, 5).map((t) => t.name).join(", ") || "none"}.\n` +
    `SUCCESSION: ${a.succession.openPositions} open positions, ${a.succession.candidatesMapped} candidates mapped. ` +
    `By stage: ${a.succession.byStage.map((s) => `${s.name} ${s.count}`).join(", ") || "none"}.\n` +
    `DATA QUALITY: average profile completeness ${a.quality.avgCompleteness}%. ` +
    `${a.attention.unverified} unverified, ${a.attention.needsUpdate} flagged, ${a.attention.missingContact} missing contact details.`;

  const stream = client.messages.stream({
    model: MATCH_MODEL,
    max_tokens: 500,
    system,
    messages: [{ role: "user", content: user }],
  });
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield event.delta.text;
    }
  }
}

function fallback(a: OperationalAnalytics): string {
  const themes = a.coverage.topThemes.slice(0, 2).map((t) => t.name).join(" and ") || "several themes";
  const skew = a.coverage.local >= a.coverage.international ? "local" : "international";
  const lines = [
    `- The directory holds ${a.directory.people} people and ${a.directory.organizations} organizations, with ${a.directory.verifiedPct}% of profiles verified.`,
    `- QF has ${a.engagement.total} recorded engagements; coverage concentrates in ${themes} and skews ${skew}.`,
    `- Succession has ${a.succession.openPositions} open positions and ${a.succession.candidatesMapped} candidates mapped across the pipeline.`,
    `- Average profile completeness is ${a.quality.avgCompleteness}%. ${a.attention.unverified} profiles await validation and ${a.attention.missingContact} lack contact details.`,
  ];
  return lines.join("\n");
}
