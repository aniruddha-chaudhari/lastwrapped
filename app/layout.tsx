import type { Metadata, Viewport } from "next";
// Fonts are bundled (no Google Fonts request), so they also embed cleanly in the PNG share card.
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/archivo/wdth.css"; // width axis: condensed hero numbers
import "@fontsource-variable/archivo/wdth-italic.css"; // condensed italic caps (Contour)
import "@fontsource/unbounded/400.css";
import "@fontsource/unbounded/800.css";
import "@fontsource/press-start-2p/400.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/700.css";
import "@fontsource/fraunces/400.css";
import "@fontsource/fraunces/400-italic.css";
import "@fontsource/fraunces/900-italic.css";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "GitHub Wrapped",
  description: "Your year in code, told loud. Paste a GitHub username and tap through.",
  openGraph: { title: "GitHub Wrapped", description: "Your year in code, told loud." },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#ff5f2e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
