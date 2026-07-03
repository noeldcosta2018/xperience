import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Newsreader } from "next/font/google";
import "./globals.css";

// Xperience type system: Plus Jakarta Sans for UI/body (--font-sans),
// Newsreader as the editorial serif for display headings (--font-serif).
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
      className={`${jakarta.variable} ${newsreader.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        {/* Resolve + apply the theme before paint (data-theme + .dark) to avoid a
            flash. First visit follows the OS preference (Obsidian or Dawn);
            Midnight is only ever a deliberate choice. Legacy values migrate. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('xp-theme');if(s==='light')s='dawn';else if(s==='dark')s='obsidian';var ok=s==='obsidian'||s==='dawn'||s==='midnight';var t=ok?s:((window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches)?'dawn':'obsidian');var el=document.documentElement;el.setAttribute('data-theme',t);if(t==='dawn'){el.classList.remove('dark')}else{el.classList.add('dark')}}catch(e){document.documentElement.setAttribute('data-theme','obsidian');document.documentElement.classList.add('dark')}})();`,
          }}
        />
        {children}
      </body>
    </html>
  );
}
