import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { TrafficProvider } from "@/components/TrafficContext";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Daily Website Traffic Forecasting Using Machine Learning",
  description:
    "Interactive SaaS analytics and machine learning web application for historical website traffic analysis and daily visitor forecasting.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <TrafficProvider>
          <AppShell>{children}</AppShell>
        </TrafficProvider>
      </body>
    </html>
  );
}
