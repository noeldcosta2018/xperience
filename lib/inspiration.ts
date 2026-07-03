// Curated "Inspiration" feed: real Qatar Foundation stories, linked back to the
// source. Titles and links are QF's (verified); teasers are short original
// summaries so we point to the articles rather than republish them. Category
// images are royalty-free Pexels stock (see public/inspiration).
//
// We use a hand-checked curated list rather than scraping the live page, because
// the source markup mixes in list numbers and section tags that produce
// malformed titles.

export const INSPIRATION_SOURCE = "https://www.qf.org.qa/stories";

export type Story = {
  title: string;
  href: string;
  category: string;
  teaser: string;
};

const CATEGORY_IMAGE: Record<string, string> = {
  Research: "/inspiration/research.jpg",
  Education: "/inspiration/education.jpg",
  "Arts & Culture": "/inspiration/arts.jpg",
  "Social Progress": "/inspiration/social.jpg",
  Community: "/inspiration/community.jpg",
};

export function storyImage(category: string): string {
  return CATEGORY_IMAGE[category] ?? "/inspiration/education.jpg";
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

export async function getStories(): Promise<Story[]> {
  return STORIES;
}
