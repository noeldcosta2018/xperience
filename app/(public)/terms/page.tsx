import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms & Conditions · Xperience" };

const sections = [
  {
    h: "1. Acceptance of these terms",
    p: "Xperience (the QF Talent Directory) is an internal platform operated for Qatar Foundation and its entities. By accessing or using the platform you agree to these terms and to any policies referenced within them. If you do not agree, do not use the platform.",
  },
  {
    h: "2. Eligibility and access",
    p: "Access is granted to authorised staff of Qatar Foundation entities. Your account is personal to you. You are responsible for keeping your credentials confidential and for all activity under your account. Access levels are determined by your entity, your role and per-profile grants, and may be changed or revoked at any time.",
  },
  {
    h: "3. Acceptable use",
    p: "You may use the platform only for legitimate Qatar Foundation business. You must not attempt to access data beyond your permissions, extract or copy records in bulk without authorisation, misrepresent information, or use the platform in a way that could harm individuals whose data it holds. Automated scraping and unauthorised integrations are prohibited.",
  },
  {
    h: "4. Confidentiality of directory information",
    p: "The directory holds sensitive information about individuals and institutions. Records are shared across QF entities to preserve institutional memory, but this is not permission to share them externally. You must treat all information as confidential and handle it in line with Qatar Foundation policy and applicable law.",
  },
  {
    h: "5. Accuracy and contributions",
    p: "Where you add or edit records, you are responsible for the accuracy of your contributions. Every change is recorded in an audit log. Profiles are soft-deleted rather than erased, to protect institutional memory.",
  },
  {
    h: "6. Intellectual property",
    p: "The platform, its design and its underlying software are the property of Qatar Foundation or its licensors. Directory content remains subject to Qatar Foundation's governance.",
  },
  {
    h: "7. Availability and changes",
    p: "The platform is provided on an as-available basis. Features may change, and access may be interrupted for maintenance. We may update these terms; continued use after an update constitutes acceptance of the revised terms.",
  },
  {
    h: "8. Contact",
    p: "Questions about these terms can be sent to directory-support@qf.org.qa.",
  },
];

export default function TermsPage() {
  return (
    <div>
      <header className="mb-10">
        <p className="text-coral-ink text-xs font-semibold tracking-[0.2em] uppercase">Legal</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Terms &amp; Conditions</h1>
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
