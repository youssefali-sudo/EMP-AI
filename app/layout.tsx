import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "EMP AI — Intelligence, in every form", description: "A multimodal AI workspace for thinking, creating, and exploring." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
