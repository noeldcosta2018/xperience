import Link from "next/link";
import Image from "next/image";
import { Footer } from "@/components/app/Footer";
import wordmark from "../../public/xperience-logo.png";
import wordmarkInk from "../../public/xperience-logo-ink.png";

// Public information pages (help, support, legal). No auth; themed via the root
// layout. Minimal header + the shared footer.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <div className="xp-bg" aria-hidden />
      <header className="xp-header bg-nav text-nav-foreground sticky top-0 z-40 border-b border-white/10">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link href="/" aria-label="Xperience home" className="leading-none">
            <Image src={wordmark} alt="Xperience" priority sizes="120px" className="xp-logo h-[18px] w-auto sm:h-5" />
            <Image src={wordmarkInk} alt="Xperience" priority sizes="120px" className="xp-logo-ink h-[18px] w-auto sm:h-5" />
          </Link>
          <Link
            href="/login"
            className="text-nav-foreground/70 hover:text-nav-foreground text-sm font-medium transition-colors"
          >
            Sign in
          </Link>
        </div>
      </header>
      <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:py-16">{children}</div>
      <Footer />
    </div>
  );
}
