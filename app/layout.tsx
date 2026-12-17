import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/outfit";
import "./globals.css";

export const metadata: Metadata = {
  title: "Famelack – Free Live TV, Radio & Webcams Worldwide",
  description: "Explore live TV, online radio, and webcams from around the world. No account, no signup, no ads.",
  applicationName: "Famelack",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#091b1d",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
