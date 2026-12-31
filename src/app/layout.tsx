import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StudioCue — AI Creative Agent",
  description: "Create and edit images and videos through natural conversation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#090B10] text-slate-100 antialiased selection:bg-indigo-500/30 selection:text-indigo-100">
        {children}
      </body>
    </html>
  );
}

