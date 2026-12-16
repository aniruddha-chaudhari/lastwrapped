import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "LastWrapped -- Your year in code", description: "A personal rewind of your GitHub year." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
