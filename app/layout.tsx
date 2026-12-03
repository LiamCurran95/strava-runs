import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trace",
  description: "Every run I've logged, mapped and replayed. Data from Strava.",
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
