import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Website Undangan — Admin",
  description: "Platform pengelolaan undangan digital.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
