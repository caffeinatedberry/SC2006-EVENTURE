import type { Metadata, Viewport } from "next";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "Eventure",
  description: "Discover events easily!",
};

export const viewport: Viewport = {
  initialScale: 1,
  width: 'device-width',
  themeColor: "#171717",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="overflow-x-hidden lg:overflow-x-auto">
      <body className="antialiased select-none bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
