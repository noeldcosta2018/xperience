import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy · Xperience" };

const sections = [
  {
    h: "1. Scope",
    p: "This notice explains how the QF Talent Directory handles information about the individuals and organizations recorded in it, and about the staff who use it. It applies to the platform operated for Qatar Foundation and its entities.",
  },
  {
    h: "2. Information we hold",
    p: "For external talent and organizations, the directory may hold names, contact details, expertise, biographies, resumes, affiliation history, QF interactions, tags, a profile photo and a LinkedIn link. For platform users, we hold account details, role and entity, sign-in activity and an audit trail of changes made.",
  },
  {
    h: "3. How information is used",
    p: "Information is used to maintain Qatar Foundation's institutional memory of its external relationships, to support search, tagging, strategic mapping and succession planning, and to administer access. AI features that suggest candidates exclude protected attributes from the ranking signal, and a person always confirms the outcome.",
  },
  {
    h: "4. Shared data, segmented access",
    p: "There is one shared directory across QF entities, so a record edited by one team is visible to another. What each user can see and edit is segmented by entity, role and per-profile grants. This design preserves institutional memory while limiting exposure of sensitive fields.",
  },
  {
    h: "5. Retention",
    p: "Profiles and their history are soft-deleted rather than erased, because the historical relationship is itself the institutional memory the platform exists to protect. Retention follows Qatar Foundation's records policy.",
  },
  {
    h: "6. Security and accountability",
    p: "Access requires authentication, activity is logged, and every change is attributable to a user through the audit log. Report suspected data exposure to security@qf.org.qa without delay.",
  },
  {
    h: "7. Your responsibilities",
    p: "As a user you must handle directory information confidentially, keep it accurate where you contribute, and only access what your role permits. Do not export or share records externally without authorisation.",
  },
  {
    h: "8. Contact",
    p: "For questions about this notice or a request relating to personal data, contact directory-support@qf.org.qa.",
  },
];

export default function PrivacyPage() {
  return (
    <div>
      <header className="mb-10">
        <p className="text-coral-ink text-xs font-semibold tracking-[0.2em] uppercase">Legal</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Privacy Notice</h1>
        <p className="text-muted-foreground mt-3 text-sm">Last updated: July 2026</p>
      </header>
      <div className="bg-card border-border rounded-xl border p-6 sm:p-8">
        {sections.map((s) => (
          <section key={s.h} className="mt-8 first:mt-0">
            <h2 className="text-foreground text-lg font-medium">{s.h}</h2>
            <p className="text-muted-foreground mt-2 leading-relaxed">{s.p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
