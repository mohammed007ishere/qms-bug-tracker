import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "QMS Bug Tracker",
  description: "Quality management system for tracking bugs across your systems",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100">
        <header className="border-b border-slate-800 bg-slate-900/60">
          <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
            <Link href="/" className="font-semibold tracking-tight text-slate-100">
              QMS Bug Tracker
            </Link>
            <nav className="flex gap-5 text-sm text-slate-300">
              <Link href="/" className="hover:text-white">
                Dashboard
              </Link>
              <Link href="/bugs" className="hover:text-white">
                Bugs
              </Link>
              <Link href="/systems" className="hover:text-white">
                Systems
              </Link>
              <Link
                href="/bugs/new"
                className="rounded-md bg-indigo-500 px-3 py-1 font-medium text-white hover:bg-indigo-400"
              >
                + New Issue
              </Link>
            </nav>
          </div>
        </header>
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
        <footer className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          QMS Bug Tracker — internal quality management tool
        </footer>
      </body>
    </html>
  );
}
