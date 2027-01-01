import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import NavbarWrapper from "@/components/NavbarWrapper";
import Footer from "@/components/Footer";
import HideInPortals from "@/components/HideInPortals";
import { themeInitScript } from "@/lib/theme-script";
import { SettingsProvider } from "@/components/SchoolSettings";
import { getSettings } from "@/lib/settings-server";
import HydrationMarker from "@/components/HydrationMarker";

// Fonts are bundled in app/fonts (latin, variable weight) instead of being
// downloaded from Google Fonts at build time, which broke Netlify builds.
const dmSans = localFont({
  src: "./fonts/dm-sans-latin-wght-normal.woff2",
  variable: "--font-dm-sans",
  weight: "100 1000",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/geist-mono-latin-wght-normal.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { fees } = await getSettings();
  return {
    title: "Gnosis Fundamental Music Academy",
    description: `Music lessons for kids, teens, and adults in Teshie, Accra. Private lessons, group workshops, and live performances. Book your GH₵${fees.intro} intro lesson today.`,
    keywords: "music school, music lessons, piano, guitar, vocals, drums, music academy",
  };
}

export const viewport: Viewport = {
  // The petrol of the opening stage.
  themeColor: "#082529",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSettings();
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${dmSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Sets light/dark before first paint to avoid a theme flash */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground" suppressHydrationWarning>
        <HydrationMarker />
        <SettingsProvider value={settings}>
        <HideInPortals>
          <NavbarWrapper />
        </HideInPortals>
        <main className="flex-1">{children}</main>
        <HideInPortals rooms>
          <Footer />
        </HideInPortals>
        </SettingsProvider>
      </body>
    </html>
  );
}
