import { TalentSearch } from "@/components/intelligence/TalentSearch";

// Suggested plain-language needs, shown as one-tap starting points.
const SUGGESTIONS = [
  "Arabic-language AI expert for a sovereign government chatbot",
  "Who can build the cross-entity talent knowledge graph?",
  "Health data scientist who works with clinical / EHR records",
  "Someone to present an AI use case to the ED and leadership",
];

export const metadata = {
  title: "Talent Intelligence · Xperience",
};

export default function IntelligencePage() {
  return (
    <div className="flex flex-col gap-8">
      <header>
        <div className="flex items-center gap-2.5">
          <span className="bg-coral h-2 w-2" aria-hidden />
          <span className="text-muted-foreground text-xs font-medium tracking-[0.18em] uppercase">
            Talent Intelligence
          </span>
        </div>
        <h1 className="xp-serif mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
          Ask for who you need.
        </h1>
        <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
          Describe the need in plain language. Claude reasons across skills, publications and QF
          history to return the people who can actually help — with the match, the reasoning, and a
          live executive briefing.
        </p>
      </header>

      <TalentSearch suggestions={SUGGESTIONS} />
    </div>
  );
}
