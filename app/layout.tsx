import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Placely — Premium Student Dashboard",
  description: "Accelerate your career with Placely's AI-powered placement dashboard.",
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
};

import { ServiceWorkerRegister } from "@/components/providers/ServiceWorkerRegister";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#0A0A0A] text-white antialiased min-h-screen`}>
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}

