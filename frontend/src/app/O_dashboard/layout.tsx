// app/(other)/O_dashboard/layout.tsx
import "@/styles/globals.css";
import Image from "next/image";
import Footer from "@/components/OrgFooter";
import Header from "@/components/OrgHeader";

export const metadata = {
  title: "Organiser Dashboard",
};

export default function ODashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main id="other" className="grid lg:grid-cols-12 not-lg:grid-rows-[auto] min-h-dvh">
      {/* Desktop-only Header */}
      <div className="lg:col-span-3 not-lg:hidden max-h-dvh sticky top-0">
        <Header />
      </div>
      {/* Mobile-only Header */}
      <div className="lg:hidden not-lg:row-span-1 grid justify-items-center items-center content-baseline py-4">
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
      <div className="lg:col-span-6 not-lg:row-span-10 text-center self-start py-12 not-lg:pt-4 not-lg:pb-20 h-full">
        {children}
      </div>
      <div className="lg:col-span-3 not-lg:row-span-1">
        {/* Footer only visible on mobile */}
        <div className="lg:hidden">
          <Footer />
        </div>
      </div>
    </main>
  );
}
