import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gappy - Your Gap Time Adventure in Japan",
  description:
    "AI-powered gap-time things-to-do platform for inbound travelers in Japan",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
