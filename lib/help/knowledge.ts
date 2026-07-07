// What the website help chatbot knows about Xperience. Used as the system
// prompt when Claude is available, and distilled into a small keyword FAQ for
// the offline fallback.

export const APP_KNOWLEDGE =
  "Xperience is Qatar Foundation's relationship intelligence directory: one shared directory of the external " +
  "people and organizations QF knows, with access segmented by role. The main areas are:\n" +
  "- Directory, People, Organizations: search and browse profiles; add and edit people and organizations. Each " +
  "person profile holds two separate histories, their affiliations (career roles over time) and QF interactions " +
  "(QF's own engagements with them), plus expertise, tags and contact.\n" +
  "- Intelligence: natural-language search that ranks experts for a need, with a match percentage and reasoning.\n" +
  "- Assistant: ask in plain language and get matching people from the directory as linked cards.\n" +
  "- Insights: operational analytics, engagement trends, coverage, top themes and expertise, succession pipeline, " +
  "data quality, tasks, marketplace, projects, and a sortable per-entity comparison table.\n" +
  "- Marketplace: post opportunities (gig, project, mentoring, advisory); the directory is matched to each and you " +
  "work candidates through a shortlist pipeline.\n" +
  "- Positions: register succession positions, map candidates, move them through stages, compare candidates and " +
  "appoint one.\n" +
  "- Projects: projects with team members drawn from the directory and linked interactions.\n" +
  "- Tasks: a kanban board to coordinate work across entities.\n" +
  "- Themes: strategic themes and the talent behind each, with an AI overview.\n" +
  "- Validation: mark a profile verified or flag it for update; profiles carry a completeness score.\n" +
  "- Import (admin): upload Excel or CSV, map columns, validate, and dedupe against the shared directory across " +
  "every QF entity before committing, so you link to existing profiles instead of duplicating.\n" +
  "- Admin: entities, users, roles, tags, expertise, succession statuses, access grants, governance, data health, " +
  "reports and integrations.\n" +
  "Data is shared across QF entities; access is segmented by role and per-profile grants. The interface is " +
  "bilingual (English and Arabic, right to left) and has several themes you can switch from the top bar.";

export type Faq = { keys: string[]; answer: string };

// Keyword FAQ for the offline fallback (no API key). Kept short and practical.
export const FAQ: Faq[] = [
  {
    keys: ["add", "create", "new person", "new profile", "add person", "add people"],
    answer:
      "To add a person, go to **People** and choose **Add person**. Fill in the details, then use the profile to add affiliations, expertise, tags and QF interactions. Organizations work the same way under **Organizations**.",
  },
  {
    keys: ["import", "upload", "excel", "csv", "spreadsheet"],
    answer:
      "Open **Import** (admin), upload an Excel or CSV file, map the columns, then validate. Rows are matched against the shared directory across every QF entity, so you link to existing profiles instead of creating duplicates. Review and commit.",
  },
  {
    keys: ["insight", "analytics", "dashboard", "chart", "report", "stats"],
    answer:
      "**Insights** has the analytics: engagement trends, coverage, top themes and expertise, the succession pipeline, data quality, tasks, marketplace, projects, and a per-entity comparison. **Reports** (admin) exports the data as CSV.",
  },
  {
    keys: ["marketplace", "opportunity", "opportunities", "gig", "match candidate"],
    answer:
      "In **Marketplace** you post an opportunity (gig, project, mentoring or advisory) and the directory is matched to it. Open the opportunity to see ranked candidates and move them through the shortlist pipeline.",
  },
  {
    keys: ["position", "succession", "candidate", "appoint", "board"],
    answer:
      "**Positions** is for succession. Register a position, map candidates from the directory, move them through the stages, compare them side by side, and appoint one when ready.",
  },
  {
    keys: ["task", "kanban", "board", "workflow"],
    answer:
      "**Tasks** is a kanban board to coordinate work across entities. Create a task, set its assignee and priority, and drag it through the columns.",
  },
  {
    keys: ["search", "find", "intelligence", "expert", "who works"],
    answer:
      "For a quick answer use the **Assistant** (ask in plain language, get people as cards). For a ranked, reasoned match use **Intelligence**. For structured filtering use the **Directory** search and filters.",
  },
  {
    keys: ["validate", "verified", "verify", "completeness", "flag"],
    answer:
      "On a person profile you can **mark it verified** or **flag it for update**. The **Validation** queue (admin) lists profiles that still need attention, and Insights shows the validated share.",
  },
  {
    keys: ["language", "arabic", "english", "translate", "rtl"],
    answer:
      "Use the language toggle in the top bar to switch between English and Arabic. The whole interface, including layout direction, follows your choice.",
  },
  {
    keys: ["theme", "dark", "light", "appearance", "colour", "color"],
    answer:
      "Open the **Theme** control in the top bar to switch appearance, including the DXC brand theme.",
  },
];

export function faqAnswer(query: string): string {
  const q = query.toLowerCase();
  let best: { hits: number; answer: string } | null = null;
  for (const item of FAQ) {
    const hits = item.keys.filter((k) => q.includes(k)).length;
    if (hits > 0 && (!best || hits > best.hits)) best = { hits, answer: item.answer };
  }
  return (
    best?.answer ??
    "I can help you use Xperience. Try asking about the directory, adding people, import, Insights, the marketplace, positions, tasks, or validation."
  );
}
