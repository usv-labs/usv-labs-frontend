import type { Metadata } from "next";
import { Geist_Mono, Inter, Source_Serif_4 } from "next/font/google";

import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/toast";

import "./globals.css";

// Inter is the prototype font; latin-ext covers ă, â, î, ș, ț
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

// Serif for calendar headings and booking titles
const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: {
    default: "Research Resource Manager – USV Labs",
    template: "%s | USV Labs",
  },
  description:
    "Rezervarea laboratoarelor Universității „Ștefan cel Mare” din Suceava.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ro"
      className={`${inter.variable} ${sourceSerif.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
        <Toaster />
      </body>
    </html>
  );
}
