import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
});

export const metadata: Metadata = {
  description: "Group Class Enrollment & Billing",
  title: {
    default: "Star Generation",
    template: "%s | Star Generation",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      className={`${dmSans.variable} h-full antialiased`}
      lang="id"
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
