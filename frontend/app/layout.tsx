import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kampus Cloud Storage | Atsal Wirdiansyah Putra_241011700407_UAS_Cloud Computing",
  description:
    "Simulasi Bucket Storage berbasis web untuk institusi pendidikan — Atsal Wirdiansyah Putra_241011700407_UAS_Cloud Computing",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
