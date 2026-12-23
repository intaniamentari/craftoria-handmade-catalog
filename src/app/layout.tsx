import type { Metadata } from "next";
import { DM_Serif_Display, Nunito_Sans } from "next/font/google";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Craftoria", template: "%s | Craftoria" },
  description: "Kelola harga bahan, produk, dan pesanan kerajinan",
};

// Self-hosted by next/font: titles in DM Serif Display, everything else in Nunito Sans.
const serif = DM_Serif_Display({ weight: "400", subsets: ["latin"], variable: "--font-dm-serif" });
const sans = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito" });

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${serif.variable} ${sans.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
