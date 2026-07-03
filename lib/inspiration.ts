// Curated "Inspiration" feed: real Qatar Foundation stories, linked back to the
// source. Titles and links are QF's; teasers are short original summaries so we
// point to the articles rather than republish them. Refreshed from
// https://www.qf.org.qa/stories.

export const INSPIRATION_SOURCE = "https://www.qf.org.qa/stories";

export type Story = {
  title: string;
  href: string;
  category: string;
  teaser: string;
};

// Live refresh: fetch the latest stories from qf.org.qa (cached hourly) and
// merge in curated teasers/categories by URL. Falls back to the curated list on
// any failure or if the page yields too few results, so the page is always good.
export async function getStories(): Promise<Story[]> {
  try {
    const res = await fetch(INSPIRATION_SOURCE, {
      next: { revalidate: 3600 },
      headers: { "user-agent": "Mozilla/5.0 (compatible; XperienceBot/1.0)" },
    });
    if (!res.ok) return STORIES;
    const html = await res.text();
    const live = extractStories(html);
    if (live.length < 3) return STORIES;
    const curated = new Map(STORIES.map((s) => [s.href, s]));
    return live.slice(0, 9).map((l) => {
      const c = curated.get(l.href);
      return {
        title: c?.title ?? l.title,
        href: l.href,
        category: c?.category ?? "Story",
        teaser: c?.teaser ?? "",
      };
    });
  } catch {
    return STORIES;
  }
}

function extractStories(html: string): { title: string; href: string }[] {
  const out: { title: string; href: string }[] = [];
  const seen = new Set<string>();
  const re = /<a[^>]+href="([^"]*\/stories\/[^"#?]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    let href = m[1];
    if (href.startsWith("/")) href = `https://www.qf.org.qa${href}`;
    // Only real article slugs: long, multi-word. Skips index + category pages
    // like /stories/social-progress or /stories/education.
    const slug = href.split("/stories/")[1]?.replace(/\/$/, "") ?? "";
    if (slug.split("-").length < 4) continue;
    const title = m[2]
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#\d+;|&[a-z]+;/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (title.length < 15 || title.length > 160) continue;
    if (seen.has(href)) continue;
    seen.add(href);
    out.push({ title, href });
  }
  return out;
}

export const STORIES: Story[] = [
  {
    title:
      "How a Qatar-Led Research Project is Targeting Breakthroughs in Treating Parkinson's Disease",
    href: "https://www.qf.org.qa/stories/how-a-qatar-led-research-project-is-targeting-breakthroughs-in-treating-parkinsons-disease",
    category: "Research",
    teaser:
      "A Qatar-led effort is pursuing new approaches to understanding and treating Parkinson's disease.",
  },
  {
    title: "A Summer of Discovery at Education City",
    href: "https://www.qf.org.qa/stories/a-summer-of-discovery-at-education-city",
    category: "Education",
    teaser:
      "How Education City's summer programmes give young people space to explore new interests and build skills.",
  },
  {
    title:
      "Lawh Wa Qalam: M. F. Husain Museum Named One of TIME's World's Greatest Places 2026",
    href: "https://www.qf.org.qa/stories/qfs-lawh-wa-qalam-m-f-husain-museum-named-one-of-the-time-worlds-greatest-places-2026",
    category: "Arts & Culture",
    teaser:
      "Education City's museum earns a place on TIME's list of the world's greatest places for 2026.",
  },
  {
    title:
      "QF Advances Global Dialogue on Families, Digital Protection for Children, and Youth Leadership at the UN",
    href: "https://www.qf.org.qa/stories/qf-advances-global-dialogue-on-supporting-families-digital-protection-for-children-and-youth-leadership-at-un-human-rights-council",
    category: "Social Progress",
    teaser:
      "QF takes the conversation on family support, children's digital safety and youth leadership to the global stage.",
  },
  {
    title: "Lawh Wa Qalam: M. F. Husain Museum Marks its Six-Month Milestone",
    href: "https://www.qf.org.qa/stories/qfs-lawh-wa-qalam-m-f-husain-museum-marks-its-six-month-milestone",
    category: "Arts & Culture",
    teaser:
      "Six months in, the museum reflects on a strong start and a fast-growing audience at Education City.",
  },
  {
    title: "QF Expands Access to the Arts Across Education City with a New Online Space",
    href: "https://www.qf.org.qa/stories/qf-expands-access-to-arts-across-education-city-with-new-online-space",
    category: "Arts & Culture",
    teaser:
      "A new digital space opens up Education City's art and cultural programming to everyone, anytime.",
  },
  {
    title: "Circle In: QF, EAA and the IOC Empower Palestinian Children Through Sport",
    href: "https://www.qf.org.qa/stories/circle-in-initiative-by-qf-eaa-and-ioc-empowers-palestinian-children-through-sport",
    category: "Community",
    teaser:
      "A three-year partnership uses sport to create safe, inclusive learning spaces for Palestinian children.",
  },
];
