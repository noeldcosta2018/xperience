import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Newsreader, Archivo, Inter, IBM_Plex_Sans_Arabic } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { getI18n } from "@/lib/i18n/server";
import { I18nProvider } from "@/components/i18n/I18nProvider";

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

// Inter drives the QF TNS Light theme (client Figma concept). Scoped to that
// theme via --font-inter in globals.css; other themes keep Plus Jakarta Sans.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Lato (self-hosted): used for the login page's main headline. --font-lato.
const lato = localFont({
  variable: "--font-lato",
  display: "swap",
  src: [
    { path: "./fonts/Lato-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Lato-Bold.ttf", weight: "700", style: "normal" },
  ],
});

// Arabic typeface, applied when the UI is in Arabic (dir="rtl"). See globals.css.
const arabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Xperience · QF Relationship Intelligence",
  description:
    "Qatar Foundation's relationship intelligence platform: the people and organizations QF knows.",
  appleWebApp: { capable: true, title: "Xperience", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#8a1538",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale, dir, dict } = await getI18n();
  return (
    <html
      lang={locale}
      dir={dir}
      className={`${jakarta.variable} ${newsreader.variable} ${archivo.variable} ${inter.variable} ${lato.variable} ${arabic.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        {/* Resolve + apply the theme before paint (data-theme + data-surface +
            .dark) to avoid a flash. First visit follows the OS preference
            (Classic dark / Signal Light). Legacy values migrate. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('xp-theme');var m={light:'signal-light',dawn:'signal-light',dark:'classic',obsidian:'classic',midnight:'cobalt'};if(m[s])s=m[s];var surf={classic:'classic','signal-dark':'glass','signal-light':'editorial',cobalt:'cobalt','horizon-dark':'glass','horizon-light':'editorial',dxc:'dxc',tns:'tns'};var t=surf[s]?s:((window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches)?'signal-light':'classic');var light=(t==='signal-light'||t==='horizon-light'||t==='dxc'||t==='tns');var el=document.documentElement;el.setAttribute('data-theme',t);el.setAttribute('data-surface',surf[t]);if(light){el.classList.remove('dark')}else{el.classList.add('dark')}}catch(e){var el=document.documentElement;el.setAttribute('data-theme','classic');el.setAttribute('data-surface','classic');el.classList.add('dark')}})();`,
          }}
        />
        <I18nProvider locale={locale} dir={dir} dict={dict}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
