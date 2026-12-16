import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import NavbarWrapper from "@/components/NavbarWrapper";
import Footer from "@/components/Footer";
import HideOnAdmin from "@/components/HideOnAdmin";
import { themeInitScript } from "@/lib/theme-script";
import HydrationMarker from "@/components/HydrationMarker";

// Fonts are bundled in app/fonts (latin, variable weight) instead of being
// downloaded from Google Fonts at build time, which broke Netlify builds.
const playfair = localFont({
  src: "./fonts/playfair-display-latin-wght-normal.woff2",
  variable: "--font-playfair",
  weight: "400 900",
  display: "swap",
});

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

export const metadata: Metadata = {
  title: "Gnosis Fundamental Music Academy",
  description:
    "Music lessons for kids, teens, and adults in Teshie, Accra. Private lessons, group workshops, and live performances. Book your GH₵50 intro lesson today.",
  keywords: "music school, music lessons, piano, guitar, vocals, drums, music academy",
};

export const viewport: Viewport = {
  // Light by default, whatever the phone's system setting.
  themeColor: "#fbf9f4",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${playfair.variable} ${dmSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Sets light/dark before first paint to avoid a theme flash */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground" suppressHydrationWarning>
        <HydrationMarker />
        <HideOnAdmin>
          <NavbarWrapper />
        </HideOnAdmin>
        <main className="flex-1">{children}</main>
        <HideOnAdmin>
          <Footer />
        </HideOnAdmin>
      </body>
    </html>
  );
}
