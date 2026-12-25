import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "CampusPass — Tech Workshops, Hackathons & QR Passes",
  description:
    "Discover developer workshops and hackathons in Nairobi, reserve seats with transactional capacity locking, export calendar invites, and check in with QR passes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen font-sans">
        {children}
      </body>
    </html>
  );
}
