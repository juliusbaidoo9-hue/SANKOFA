import type { Metadata } from "next";
import { ADLaM_Display, Inter, Poppins } from "next/font/google";
import "./globals.css";

// Brand Guide v1.3: Poppins headlines, Inter body, ADLaM Display for the logotype only.
const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});
const adlam = ADLaM_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-logo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sankofa — Editorial & Admin Console",
  description: "Learn it. Build it. Your pocket MBA. Internal CMS and /api/v1 backend host.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable} ${adlam.variable}`}>
      <body>{children}</body>
    </html>
  );
}
