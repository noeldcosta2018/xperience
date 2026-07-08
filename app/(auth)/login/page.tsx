import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { LogIn, ShieldCheck, Users, Network, TreeDeciduous } from "lucide-react";
import { signIn } from "@/lib/auth";
import { getEntityBySlug } from "@/lib/tenant/entity";
import { XperienceButton } from "@/components/ui/xperience-button";
import { QatarCrest } from "@/components/app/QatarCrest";
import { getI18n } from "@/lib/i18n/server";
import wordmark from "../../../public/xperience-logo.png";

const VALUE_POINTS = [
  { icon: Network, key: "login.point1" as const },
  { icon: ShieldCheck, key: "login.point2" as const },
  { icon: Users, key: "login.point3" as const },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const requestHeaders = await headers();
  const slug = requestHeaders.get("x-qf-entity-slug");
  const entity = slug ? await getEntityBySlug(slug) : null;
  const { error } = await searchParams;
  const { t } = await getI18n();

  async function login(formData: FormData) {
    "use server";
    try {
      await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        redirectTo: "/directory",
      });
    } catch (err) {
      if (err instanceof AuthError) redirect("/login?error=1");
      throw err;
    }
  }

  const inputClass =
    "border-border-strong bg-background text-foreground placeholder:text-foreground-muted focus-visible:border-accent-coral focus-visible:ring-accent-coral/30 h-11 w-full rounded-lg border px-3.5 text-sm outline-none transition focus-visible:ring-2";

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Left — branding panel */}
      <aside className="xp-auth-hero relative hidden overflow-hidden lg:block">
        <Image src="/hero-campus.jpg" alt="" fill priority sizes="55vw" className="xp-auth-photo object-cover" />
        <div
          className="xp-auth-overlay absolute inset-0"
          style={{
            background:
              "linear-gradient(160deg, rgba(122,18,48,0.86) 0%, rgba(20,12,20,0.82) 55%, rgba(11,12,16,0.9) 100%)",
          }}
        />
        {/* TNS theme watermark: a large faint tree (hidden on other themes) */}
        <TreeDeciduous
          className="xp-auth-tree pointer-events-none absolute -right-16 -bottom-24 h-[125%] w-auto"
          strokeWidth={0.6}
          aria-hidden
        />
        <div className="xp-auth-content relative flex h-full flex-col justify-between p-12 text-white">
          <Image src={wordmark} alt="Xperience" priority className="xp-word-login h-7 w-auto self-start" />
          <span className="xp-logo-tns self-start" aria-label="Qatar Foundation">
            <TreeDeciduous className="h-10 w-10 text-[#0a3c34]" strokeWidth={1.5} aria-hidden />
          </span>
          {/* App copy (all themes except TNS) */}
          <div className="xp-auth-app max-w-md">
            <p className="xp-auth-eyebrow text-xs font-semibold tracking-[0.22em] text-white/70 uppercase">
              {t("login.eyebrow")}
            </p>
            <h2 className="xp-serif mt-4 text-4xl leading-tight font-medium text-balance">
              {t("login.title")}
            </h2>
            <ul className="mt-8 flex flex-col gap-4">
              {VALUE_POINTS.map((p) => (
                <li key={p.key} className="xp-auth-point flex items-start gap-3 text-sm text-white/85">
                  <span className="xp-auth-ico mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                    <p.icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="leading-relaxed">{t(p.key)}</span>
                </li>
              ))}
            </ul>
          </div>
          {/* TNS copy (matches the client Figma exactly) */}
          <div className="xp-auth-tns-copy max-w-xl">
            <h2 className="text-[2.6rem] leading-[1.1] font-semibold tracking-[-0.02em] text-[#1a1a1a]">
              Welcome, To Qatar Foundation Talents Networking Solution
            </h2>
            <p className="mt-4 max-w-sm text-base leading-relaxed text-[#5a5a5e]">
              Pioneering research and innovative solutions for global challenges.
            </p>
          </div>
          <div className="xp-auth-foot flex items-center gap-3 text-xs text-white/60">
            <QatarCrest className="h-9 w-9" />
            <span>{t("login.footnote")}</span>
          </div>
        </div>
      </aside>

      {/* Right — sign-in */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Image src={wordmark} alt="Xperience" className="xp-word-login h-6 w-auto" />
            <span className="xp-logo-tns" aria-label="Qatar Foundation">
              <TreeDeciduous className="h-8 w-8 text-[#0a3c34]" strokeWidth={1.5} aria-hidden />
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">{t("login.signIn")}</h1>
          <p className="text-muted-foreground mt-1.5 text-sm" data-testid="entity-name">
            {entity ? entity.name : t("login.subtitle")}
          </p>

          {error && (
            <p
              className="border-destructive/30 bg-destructive/10 text-destructive mt-5 rounded-lg border px-3.5 py-2.5 text-sm"
              data-testid="login-error"
              role="alert"
            >
              {t("login.errorInvalid")}
            </p>
          )}

          <form action={login} className="mt-6 flex flex-col gap-4">
            <div className="grid gap-1.5">
              <label htmlFor="email" className="text-foreground text-sm font-medium">
                {t("login.workEmail")}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder={t("login.emailPlaceholder")}
                className={inputClass}
              />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="password" className="text-foreground text-sm font-medium">
                {t("login.password")}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="••••••••"
                className={inputClass}
              />
            </div>
            <XperienceButton
              type="submit"
              variant="primary"
              size="md"
              leadingIcon={<LogIn className="xp-flip-rtl h-4 w-4" />}
              className="mt-1 w-full"
            >
              {t("login.signInCta")}
            </XperienceButton>
          </form>

          {/* Data-sharing disclaimer */}
          <p className="text-muted-foreground bg-muted/60 border-border mt-6 rounded-lg border px-3.5 py-3 text-xs leading-relaxed">
            {t("login.note")}
          </p>

          <div className="text-muted-foreground mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <Link href="/help" className="hover:text-foreground transition-colors">
              {t("login.help")}
            </Link>
            <Link href="/support" className="hover:text-foreground transition-colors">
              {t("footer.support")}
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">
              {t("footer.terms")}
            </Link>
            <Link href="/privacy" className="hover:text-foreground transition-colors">
              {t("footer.privacy")}
            </Link>
            <span className="text-muted-foreground/70 ms-auto">
              {t("login.needAccess")}{" "}
              <a href="mailto:directory-support@qf.org.qa" className="text-coral-ink hover:underline">
                {t("login.contactUs")}
              </a>
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
