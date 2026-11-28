import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Carousel Studio | AI carousels, fully editable",
  description: "Turn one idea into a polished, editable social media carousel.",
  icons: { icon: "/logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning><body className={`${geist.variable} ${geistMono.variable} antialiased`} suppressHydrationWarning><Script id="theme-init" strategy="beforeInteractive">{`(function(){try{var c=localStorage.getItem('carousel-theme')||'system';var d=c==='dark'||(c==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';document.documentElement.dataset.themeChoice=c}catch(e){}})()`}</Script>{children}</body></html>;
}
