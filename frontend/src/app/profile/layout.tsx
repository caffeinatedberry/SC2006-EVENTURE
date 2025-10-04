import "@/styles/globals.css";
import Image from "next/image";
import { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Profile - Eventure",
};

export default function ProfileLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currentPath = "profile";
  return (
    <html lang="en" className="overflow-x-hidden lg:overflow-x-auto">
      <body className="antialiased select-none bg-background text-foreground">
        <main id="feed" className="grid lg:grid-cols-12 not-lg:grid-rows-12 min-h-dvh">
          {/* Desktop-only Header */}
          <div className="lg:col-span-3 not-lg:hidden">
            <Header currentPath={currentPath} />
          </div>
          {/* Mobile-only Header */}
          <div className="lg:hidden not-lg:row-span-1 grid justify-items-center items-end">
            <a href="/" className="grid grid-cols-[auto_1fr] col-span-4">
              <div className="relative h-10 w-10 rounded-full bg-white border-4 border-white">
                <Image 
                  id="logo"
                  src="/logo.svg"
                  alt="Logo"
                  className="object-cover aspect-square"
                  fill
                  priority
                />
              </div>
              <div className="my-auto px-4">
                <h1 className="text-2xl">Eventure</h1>
              </div>
            </a>
          </div>
          <div className="lg:col-span-6 not-lg:row-span-10 text-center self-start py-12">
            {children}
          </div>
          <div className="lg:col-span-3 not-lg:row-span-1">
            {/* Footer only visible on mobile */}
            <div className="lg:hidden w-full h-full">
              <Footer currentPath={currentPath} />
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
