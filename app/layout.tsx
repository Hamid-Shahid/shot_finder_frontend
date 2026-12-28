import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShotFinder",
  description: "Search your videos by what is said and what is shown",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
