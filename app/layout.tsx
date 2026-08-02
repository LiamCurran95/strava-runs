import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Strava Runs Map",
  description: "All my Strava runs, ever.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
