import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kampus Cloud Storage API",
  description: "Backend API-only Next.js 14 - Atsal Wirdiansyah Putra_241011700407_UAS_Cloud Computing",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
