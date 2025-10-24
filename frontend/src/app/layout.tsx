import "@/styles/globals.css";
import type { Metadata, Viewport } from "next";
import SessionProvider from "@/app/providers/SessionProvider";
import { ReactQueryProvider } from "./providers/QueryProvider";

export const metadata: Metadata = {
  title: "Eventure - Find events easily!",
  description: "Start your Eventure today!",
};

export const viewport: Viewport = {
  initialScale: 1,
  width: "device-width",
  themeColor: "#171717",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="overflow-x-hidden lg:overflow-x-auto">
      <body className="antialiased select-none bg-background text-foreground">
        <ReactQueryProvider>
          <SessionProvider>{children}</SessionProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}
