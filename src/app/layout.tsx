import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { WorkProvider } from "@/lib/store";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "WorkRadar",
  description: "Know what matters today, what happened and who is blocked.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Applies the saved theme before the page paints, so dark mode does not flash white.
const themeScript = `try{var t=localStorage.getItem('wr-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <WorkProvider>{children}</WorkProvider>
      </body>
    </html>
  );
}
