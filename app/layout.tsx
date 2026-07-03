import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Newsreader, Archivo } from "next/font/google";
import "./globals.css";

// Xperience type system: Plus Jakarta Sans for UI/body (--font-sans),
// Newsreader as the editorial serif (--font-serif, Classic display), Archivo as
// the condensed uppercase display for the redesign themes (--font-display).
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600"],
});

const archivo = Archivo({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Xperience · QF Relationship Intelligence",
  description:
    "Qatar Foundation's relationship intelligence platform: the people and organizations QF knows.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${newsreader.variable} ${archivo.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        {/* Resolve + apply the theme before paint (data-theme + .dark) to avoid a
            flash. Four themes; Signal Light is the only light one. First visit
            follows the OS preference (Classic dark / Signal Light). Legacy values
            migrate. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('xp-theme');var m={light:'signal-light',dawn:'signal-light',dark:'classic',obsidian:'classic',midnight:'cobalt'};if(m[s])s=m[s];var ok=s==='classic'||s==='signal-dark'||s==='signal-light'||s==='cobalt';var t=ok?s:((window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches)?'signal-light':'classic');var el=document.documentElement;el.setAttribute('data-theme',t);if(t==='signal-light'){el.classList.remove('dark')}else{el.classList.add('dark')}}catch(e){document.documentElement.setAttribute('data-theme','classic');document.documentElement.classList.add('dark')}})();`,
          }}
        />
        {children}
      </body>
    </html>
  );
}
