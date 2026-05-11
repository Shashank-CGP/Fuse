import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/app/providers";
import { TopNav } from "@/app/components/TopNav";

export const metadata: Metadata = {
  title: "Fuse — Credit & Risk",
  description: "Crown Gas & Power internal credit and risk review platform",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[var(--color-page)] text-[var(--color-body)] antialiased">
        <AppProviders>
          <TopNav />
          <main className="flex-1">{children}</main>
        </AppProviders>
      </body>
    </html>
  );
}
