import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EMP AI — Your Ultimate AI Assistant",
  description: "مساعدك الذكي للتعلم والإبداع والإنجاز.",
  applicationName: "EMP AI",
  manifest: "/manifest.webmanifest",
  themeColor: "#071B49",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
    apple: [{ url: "/icon.svg", type: "image/svg+xml" }]
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
