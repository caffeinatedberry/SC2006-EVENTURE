import Footer from '@/components/Footer';
import Header from '@/components/Header';

export default function Home() {
  return (
    <main id="feed" className="grid lg:grid-cols-12 not-lg:grid-rows-12 min-h-dvh">
      <div className="lg:col-span-3 not-lg:row-span-1">
        <Header />
      </div>
      <div className="lg:col-span-6 not-lg:row-span-10 text-center self-center">
        Main Content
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
