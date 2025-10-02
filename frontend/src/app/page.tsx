"use client";
import { cn } from "@/lib/utils";
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { CardStack } from '@/components/CardStack';

export default function Home() {
  return (
    <main id="feed" className="grid lg:grid-cols-12 not-lg:grid-rows-12 min-h-dvh">
      <div className="lg:col-span-3 not-lg:row-span-1">
        <Header />
      </div>
      <div className="lg:col-span-6 not-lg:row-span-10 text-center self-center">
      <div className="h-full w-full flex items-center justify-center overflow-x-clip">
        <CardStack items={CARDS} />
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

// Dummy data for testing only
const CARDS = [
  {
    id: 0,
    name: "USS Halloween Horror Nights 13",
    venue: "ABC Avenue, Sentosa",
    imageUrls: [
      "https://media.universalparksusa.com/wp-content/uploads/2025/08/Chainsaw-Man-The-Chaos-key-art-HHN-at-USH-2025.jpg",
    ],
  },
  {
    id: 1,
    name: "BLACKPINK World Tour, Singapore",
    venue: "National Stadium",
    imageUrls: [
      "https://res.klook.com/image/upload/v1749625194/dbdfb6buwsnxhvernffx.jpg",
    ],
  },
  {
    id: 2,
    name: "The Christmas Atelier 2025",
    venue: "The Cube, Asia Square",
    imageUrls: [
      "https://res.klook.com/image/upload/TCA_KV_for_Klook_Splash_Ad_-_800x1066_jsusdw.webp",
    ],
  },
];
