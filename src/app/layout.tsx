import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "CafeLoops", template: "%s · CafeLoops" },
  description: "A hospitality toolkit for independent cafes and restaurants.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
