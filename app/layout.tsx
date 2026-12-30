import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FixTag — Every appliance has a story. FixTag remembers it.",
  description: "Every appliance has a story. FixTag remembers its details, documents and service history.",
  manifest: "/manifest.json",
  themeColor: "#102b2a"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
