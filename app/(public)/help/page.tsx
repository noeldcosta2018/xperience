import type { Metadata } from "next";
import { Search, Users2, Tags, Target, Upload, ShieldCheck, Palette } from "lucide-react";

export const metadata: Metadata = { title: "Help · Xperience" };

const sections = [
  {
    icon: Search,
    title: "Search the directory",
    body: "Use the search bar on the home screen to find people and organizations by name, expertise, region or QF relationship. Switch scope between All, People and Organizations, then open the Refine results panel to narrow by expertise, organization type, tags and QF involvement. Every filter is reflected in the URL, so you can bookmark or share a search.",
  },
  {
    icon: Users2,
    title: "Read a profile",
    body: "A person profile keeps two separate timelines: their affiliation history (where they have worked, past and present) and QF's own interaction history (talks, consultancies, panels). You will also find their resume, expertise, contact details and a LinkedIn link. Organization profiles list everyone ever affiliated with them, so institutional memory is preserved even after people move on.",
  },
  {
    icon: Tags,
    title: "Tag and map",
    body: "Editors can tag profiles against QF strategic initiatives, themes and demographics. Tags power search and strategic mapping. One profile can carry many tags at once.",
  },
  {
    icon: Target,
    title: "Succession and nominations",
    body: "The Positions area lets entities register key roles and map candidates from the directory to them. Each mapping carries a status through the succession pipeline. AI suggestions can rank candidates for a position; a person always confirms the mapping.",
  },
  {
    icon: Upload,
    title: "Import legacy data",
    body: "Admins can import spreadsheets of existing contacts, map the columns, review and clean the rows, and dedupe against existing profiles before committing them to the directory.",
  },
  {
    icon: ShieldCheck,
    title: "Access and roles",
    body: "Data is shared across QF entities, but what you can see and edit depends on your entity, your role and per-profile grants. If you cannot edit something you expected to, ask a workspace admin about access.",
  },
  {
    icon: Palette,
    title: "Appearance",
    body: "Use the Theme control in the header to switch between the Classic, Signal Dark, Signal Light, Cobalt Intelligence and Horizon themes. Your choice is remembered on this device.",
  },
];

export default function HelpPage() {
  return (
    <div>
      <header className="mb-10">
        <p className="text-coral-ink text-xs font-semibold tracking-[0.2em] uppercase">Help centre</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          How to use Xperience
        </h1>
        <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
          A quick guide to searching the directory, reading profiles, tagging, succession
          planning, imports and access. Still stuck? See{" "}
          <a href="/support" className="text-coral-ink hover:underline">
            Support
          </a>
          .
        </p>
      </header>

      <div className="flex flex-col gap-4">
        {sections.map((s) => (
          <section key={s.title} className="bg-card border-border rounded-xl border p-6">
            <div className="flex items-start gap-4">
              <span className="bg-muted text-foreground flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="text-lg font-medium">{s.title}</h2>
                <p className="text-muted-foreground mt-1.5 leading-relaxed">{s.body}</p>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
