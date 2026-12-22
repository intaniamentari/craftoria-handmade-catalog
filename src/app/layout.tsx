import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Craftoria", template: "%s | Craftoria" },
  description: "Kelola stok, produk, dan pesanan kerajinan",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
