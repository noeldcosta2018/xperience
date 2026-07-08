import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { LogIn, ShieldCheck, Users, Network } from "lucide-react";
import { signIn } from "@/lib/auth";
import { QfTree } from "@/components/app/QfTree";
import { ThemeControls } from "@/components/app/ThemeControls";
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

// The Microsoft four-square mark, per the client login spec.
function MicrosoftMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 21 21" aria-hidden focusable="false">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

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

  // TNS sign-in: Microsoft Entra ID (SSO). Works once Entra is provisioned; in
  // environments without it, next-auth reports the error and we surface it.
  async function loginEntra() {
    "use server";
    try {
      await signIn("microsoft-entra-id", { redirectTo: "/directory" });
    } catch (err) {
      if (err instanceof AuthError) redirect("/login?error=1");
      throw err;
    }
  }

  const inputClass =
    "border-border-strong bg-background text-foreground placeholder:text-foreground-muted focus-visible:border-accent-coral focus-visible:ring-accent-coral/30 h-11 w-full rounded-lg border px-3.5 text-sm outline-none transition focus-visible:ring-2";

  return (
    <>
      {/* Theme picker — available before login in every theme, including tns
          (it sits outside both login blocks so the CSS toggle never hides it). */}
      <div className="fixed top-4 end-4 z-50">
        <ThemeControls />
      </div>

      {/* ===================== Classic login (all themes except TNS) ===================== */}
      <main className="xp-login-classic grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
        <aside className="relative hidden overflow-hidden lg:block">
          <Image src="/hero-campus.jpg" alt="" fill priority sizes="55vw" className="object-cover" />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(160deg, rgba(122,18,48,0.86) 0%, rgba(20,12,20,0.82) 55%, rgba(11,12,16,0.9) 100%)",
            }}
          />
          <div className="relative flex h-full flex-col justify-between p-12 text-white">
            <Image src={wordmark} alt="Xperience" priority className="h-7 w-auto self-start" />
            <div className="max-w-md">
              <p className="text-xs font-semibold tracking-[0.22em] text-white/70 uppercase">
                {t("login.eyebrow")}
              </p>
              <h2 className="xp-serif mt-4 text-4xl leading-tight font-medium text-balance">
                {t("login.title")}
              </h2>
              <ul className="mt-8 flex flex-col gap-4">
                {VALUE_POINTS.map((p) => (
                  <li key={p.key} className="flex items-start gap-3 text-sm text-white/85">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                      <p.icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="leading-relaxed">{t(p.key)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex items-center gap-3 text-xs text-white/60">
              <QatarCrest className="h-9 w-9" />
              <span>{t("login.footnote")}</span>
            </div>
          </div>
        </aside>

        <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-8 lg:hidden">
              <Image src={wordmark} alt="Xperience" className="h-6 w-auto" />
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
                <input id="email" name="email" type="email" autoComplete="email" required placeholder={t("login.emailPlaceholder")} className={inputClass} />
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="password" className="text-foreground text-sm font-medium">
                  {t("login.password")}
                </label>
                <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="••••••••" className={inputClass} />
              </div>
              <XperienceButton type="submit" variant="primary" size="md" leadingIcon={<LogIn className="xp-flip-rtl h-4 w-4" />} className="mt-1 w-full">
                {t("login.signInCta")}
              </XperienceButton>
            </form>
            <p className="text-muted-foreground bg-muted/60 border-border mt-6 rounded-lg border px-3.5 py-3 text-xs leading-relaxed">
              {t("login.note")}
            </p>
            <div className="text-muted-foreground mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
              <Link href="/help" className="hover:text-foreground transition-colors">{t("login.help")}</Link>
              <Link href="/support" className="hover:text-foreground transition-colors">{t("footer.support")}</Link>
              <Link href="/terms" className="hover:text-foreground transition-colors">{t("footer.terms")}</Link>
              <Link href="/privacy" className="hover:text-foreground transition-colors">{t("footer.privacy")}</Link>
              <span className="text-muted-foreground/70 ms-auto">
                {t("login.needAccess")}{" "}
                <a href="mailto:directory-support@qf.org.qa" className="text-coral-ink hover:underline">{t("login.contactUs")}</a>
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* ===================== TNS login (client Figma spec, tns theme only) ===================== */}
      <div
        className="xp-login-tns min-h-dvh grid lg:grid-cols-[1.24fr_1fr]"
        style={{ fontFamily: "var(--font-inter), Inter, Arial, sans-serif" }}
      >
        {/* Left — branding + headline */}
        <aside className="relative hidden overflow-hidden lg:block" style={{ backgroundColor: "#f5f6f4" }}>
          {/* subtle dot grid, ~12px spacing */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: "radial-gradient(rgba(20,30,26,0.06) 1px, transparent 1.3px)",
              backgroundSize: "12px 12px",
            }}
          />
          {/* large faint tree watermark behind the headline */}
          <QfTree
            className="pointer-events-none absolute"
            style={{ left: "23%", top: "24%", width: "62%", height: "auto", color: "#ffffff", opacity: 0.5 }}
          />
          {/* logo top-left, ~94/27, deep green */}
          <span className="absolute" style={{ left: "94px", top: "27px" }} aria-label="Qatar Foundation">
            <QfTree style={{ color: "#00483a", height: "42px", width: "auto" }} />
          </span>
          {/* headline block, left-aligned, near vertical centre */}
          <div className="relative flex h-full flex-col justify-center" style={{ paddingLeft: "92px", paddingRight: "40px" }}>
            <h1 style={{ fontFamily: "var(--font-lato), 'Lato', Arial, sans-serif", fontWeight: 700, fontSize: "clamp(2rem,2.55vw,48px)", lineHeight: 1.28, letterSpacing: "-0.02em", color: "#050505" }}>
              Welcome to Qatar Foundation
              <br />
              Talent Networking Program
            </h1>
            <p style={{ marginTop: "18px", fontWeight: 400, fontSize: "21px", lineHeight: 1.4, color: "#5f6368", maxWidth: "740px" }}>
              Pioneering research and innovative solutions for global challenges.
            </p>
          </div>
        </aside>

        {/* Right — Entra ID sign-in only */}
        <div
          className="relative flex flex-col justify-center px-8 sm:px-12 lg:pl-[130px] lg:pr-16"
          style={{ background: "linear-gradient(135deg,#f7f8f7 0%,#eef2f0 40%,#e7ecea 72%,#f4f5f4 100%)" }}
        >
          <div className="absolute inset-y-0 start-0 hidden w-px bg-white/90 lg:block" aria-hidden />
          <span className="mb-10 lg:hidden" aria-label="Qatar Foundation">
            <QfTree style={{ color: "#00483a", height: "38px", width: "auto" }} />
          </span>
          <div style={{ maxWidth: "460px" }}>
            <h2 style={{ fontWeight: 700, fontSize: "31px", lineHeight: 1.2, letterSpacing: "-0.01em", color: "#050505" }}>
              Sign In to continue
            </h2>
            <p style={{ marginTop: "12px", fontWeight: 400, fontSize: "19px", lineHeight: 1.4, color: "#5d646a" }}>
              Sign in with your Qatar Foundation account to continue.
            </p>
            {error && (
              <p className="mt-6 rounded-2xl border px-4 py-3 text-sm" style={{ borderColor: "#e3b7a6", background: "#fbeee7", color: "#b4552a" }} role="alert">
                {t("login.errorInvalid")}
              </p>
            )}

            {/* Standard email + password (the seeded accounts) */}
            <form action={login} className="mt-7 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="tns-email" className="text-[13px] font-medium" style={{ color: "#5d646a" }}>
                  Email
                </label>
                <input
                  id="tns-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@qf.org.qa"
                  className="h-[52px] w-full rounded-full border border-[#dfe4e2] bg-[#f7f8f7] px-5 text-[15px] text-[#1a1a1a] outline-none transition placeholder:text-[#9aa0a3] focus:border-[#0a3c34] focus:ring-2 focus:ring-[#0a3c34]/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="tns-password" className="text-[13px] font-medium" style={{ color: "#5d646a" }}>
                  Password
                </label>
                <input
                  id="tns-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  className="h-[52px] w-full rounded-full border border-[#dfe4e2] bg-[#f7f8f7] px-5 text-[15px] text-[#1a1a1a] outline-none transition placeholder:text-[#9aa0a3] focus:border-[#0a3c34] focus:ring-2 focus:ring-[#0a3c34]/20"
                />
              </div>
              <button
                type="submit"
                className="mt-1 h-[52px] w-full rounded-full text-[15px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(10,60,52,0.5)] transition hover:-translate-y-0.5"
                style={{ background: "#0a3c34" }}
              >
                Sign in
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3 text-xs" style={{ color: "#9aa0a3" }}>
              <span className="h-px flex-1" style={{ background: "#dfe4e2" }} aria-hidden />
              or
              <span className="h-px flex-1" style={{ background: "#dfe4e2" }} aria-hidden />
            </div>

            {/* Microsoft Entra ID (SSO) */}
            <form action={loginEntra}>
              <button
                type="submit"
                className="group flex h-[64px] w-full items-center justify-center gap-3 rounded-full transition-transform hover:-translate-y-0.5"
                style={{
                  background: "#f4f7f7",
                  border: "1px solid rgba(0,0,0,0.06)",
                  boxShadow: "0 10px 22px rgba(0,0,0,0.06)",
                }}
              >
                <MicrosoftMark size={28} />
                <span style={{ fontWeight: 600, fontSize: "15px", letterSpacing: "0.02em", color: "#7b8083", textTransform: "uppercase" }}>
                  Login via Entra ID
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
