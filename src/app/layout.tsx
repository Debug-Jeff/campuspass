import type { Metadata } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-serif",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "CampusPass — Tech Workshops, Hackathons & QR Passes",
  description:
    "Discover developer workshops and hackathons in Nairobi, reserve seats with transactional capacity locking, export calendar invites, and check in with QR passes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-[#f6f4ef] font-sans text-stone-900 antialiased">
        {children}
      </body>
    </html>
  );
}
