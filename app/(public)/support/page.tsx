import type { Metadata } from "next";
import { Mail, Phone, Clock, LifeBuoy, AlertTriangle } from "lucide-react";

export const metadata: Metadata = { title: "Support · Xperience" };

const channels = [
  {
    icon: Mail,
    title: "Email support",
    lines: ["directory-support@qf.org.qa"],
    note: "Best for access requests, data corrections and general questions. Typical response within one business day.",
    href: "mailto:directory-support@qf.org.qa",
  },
  {
    icon: Phone,
    title: "Service desk",
    lines: ["+974 4454 0000", "Ext. 2030"],
    note: "For urgent access or sign-in issues during working hours.",
    href: "tel:+97444540000",
  },
  {
    icon: Clock,
    title: "Hours",
    lines: ["Sunday to Thursday", "8:00 to 16:00 (AST)"],
    note: "Requests received outside these hours are handled the next business day.",
  },
];

export default function SupportPage() {
  return (
    <div>
      <header className="mb-10">
        <p className="text-coral-ink text-xs font-semibold tracking-[0.2em] uppercase">Support</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Get help with the directory
        </h1>
        <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
          Reach the Xperience team for access, data or technical issues. For guidance on using the
          application, see the{" "}
          <a href="/help" className="text-coral-ink hover:underline">
            Help centre
          </a>
          .
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {channels.map((c) => (
          <section key={c.title} className="bg-card border-border rounded-xl border p-6">
            <span className="bg-muted text-foreground flex h-10 w-10 items-center justify-center rounded-lg">
              <c.icon className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="mt-4 text-base font-medium">{c.title}</h2>
            <div className="mt-1.5">
              {c.lines.map((l) =>
                c.href ? (
                  <a key={l} href={c.href} className="text-coral-ink block text-sm font-medium hover:underline">
                    {l}
                  </a>
                ) : (
                  <p key={l} className="text-foreground text-sm font-medium">
                    {l}
                  </p>
                ),
              )}
            </div>
            <p className="text-muted-foreground mt-2 text-xs leading-relaxed">{c.note}</p>
          </section>
        ))}
      </div>

      <section className="bg-card border-border mt-4 rounded-xl border p-6">
        <div className="flex items-start gap-4">
          <span className="bg-muted text-foreground flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
            <LifeBuoy className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-medium">What to include in a request</h2>
            <ul className="text-muted-foreground mt-2 flex list-disc flex-col gap-1.5 pl-5 leading-relaxed">
              <li>Your name, QF entity and role.</li>
              <li>A link to the profile or page involved, where relevant.</li>
              <li>What you expected to happen and what happened instead.</li>
              <li>For access requests: the records or capability you need and why.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="border-coral/30 bg-coral/5 mt-4 flex items-start gap-4 rounded-xl border p-6">
        <AlertTriangle className="text-coral-ink mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <p className="text-muted-foreground text-sm leading-relaxed">
          The directory holds sensitive institutional information. Never share credentials, and
          report any suspected data exposure to{" "}
          <a href="mailto:security@qf.org.qa" className="text-coral-ink font-medium hover:underline">
            security@qf.org.qa
          </a>{" "}
          immediately.
        </p>
      </section>
    </div>
  );
}
