import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function FeedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main
      id="feed"
      className="grid lg:grid-cols-12 not-lg:grid-rows-12 min-h-dvh"
    >
      <div className="lg:col-span-3 not-lg:row-span-1">
        <Header />
      </div>
      <div className="lg:col-span-6 not-lg:row-span-10 text-center self-center block h-full">
        <div className="h-full w-full flex items-center justify-center not-lg:overflow-x-clip">
          {children}
        </div>
      </div>
      <div className="lg:col-span-3 not-lg:row-span-1">
        {/* Footer only visible on mobile */}
        <div className="lg:hidden w-full h-full">
          <Footer />
        </div>
      </div>
    </main>
  );
}
