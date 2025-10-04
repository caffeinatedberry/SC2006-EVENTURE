"use client";
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { CardStack } from '@/components/CardStack';

export default function Home() {
  const currentPath = "home";
  return (
    <main id="feed" className="grid lg:grid-cols-12 not-lg:grid-rows-12 min-h-dvh">
      <div className="lg:col-span-3 not-lg:row-span-1">
        <Header currentPath={currentPath} />
      </div>
      <div className="lg:col-span-6 not-lg:row-span-10 text-center self-center">
      <div className="h-full w-full flex items-center justify-center not-lg:overflow-x-clip">
        <CardStack items={CARDS} />
      </div>
      </div>
      <div className="lg:col-span-3 not-lg:row-span-1">
        {/* Footer only visible on mobile */}
        <div className="lg:hidden w-full h-full">
          <Footer currentPath='home' />
        </div>
      </div>
    </main>
  );
}

// Dummy data for testing only
const CARDS = [
  {
    id: 0,
    title: "USS Halloween Horror Nights 13",
    description: "This year’s Halloween special unfolds in three thrilling chapters, each more terrifying and unforgettable than the last. Dare to see if you survive the night!",
    venue: "ABC Avenue, Sentosa",
    dates: "4 Sep - 2 Nov, 2025",
    media: [
      "https://media.universalparksusa.com/wp-content/uploads/2025/08/Chainsaw-Man-The-Chaos-key-art-HHN-at-USH-2025.jpg",
    ],
  },
  {
    id: 1,
    title: "BLACKPINK World Tour, Singapore",
    description: "Global icons BLACKPINK announced the highly anticipated Asia leg of their WORLD TOUR <DEADLINE>, set to launch this fall. Promoted by Live Nation, the newly added dates kick off Saturday, October 18 in Kaohsiung at Kaohsiung National Stadium and include multi-night runs in Bangkok, Jakarta, Manila, and Singapore, before concluding with back-to-back shows at Kai Tak Stadium in Hong Kong in January 2026.\n\nThe Asia leg follows BLACKPINK’s stadium tour across North America, Europe, and the UK this summer. The WORLD TOUR <DEADLINE> marks the group’s first headline trek since their historic Born Pink World Tour (2022–2023), which became the highest-grossing tour by a girl group and drew over 1.8 million fans worldwide. With their powerful live shows and record-breaking milestones, BLACKPINK continues to redefine what global success looks like in pop. The group also remains the most-subscribed artist on YouTube, with over 98.8 million subscribers.",
    venue: "National Stadium",
    dates: "29 - 30 Nov, 2025",
    media: [
      "https://res.klook.com/image/upload/v1749625194/dbdfb6buwsnxhvernffx.jpg",
    ],
  },
  {
    id: 2,
    title: "The Christmas Atelier 2025",
    description: "Step into Singapore’s favourite holiday market - The Christmas Atelier, curated by The Atelier & Co. This highly anticipated annual event brings together over 100 artisanal brands, offering the finest in fashion, beauty, lifestyle, home, and gourmet delights. Prepare for a day of exquisite shopping, immersive experiences, and festive photo opportunities, all set within a magical Christmas wonderland brought to life by The Floral Atelier’s signature large-scale styling artistry.\n\nThis year’s decorative theme for The Christmas Atelier is Candy Emporium. Asia Square will be transformed into a whimsical wonderland filled with vibrant colours, decadent treats, and irresistible holiday charm. The Christmas Atelier is more than a fair - it’s the ultimate celebration of the art of giving. Whether you’re looking for the perfect gift, an afternoon of festive indulgence, or simply to immerse yourself in the season’s magic, this is the event to mark on your calendar.\n\nDon’t miss the chance to experience Singapore’s most anticipated holiday market. Join us at The Christmas Atelier and make this festive season truly unforgettable.🎄🛍️🎁✨",
    venue: "The Cube, Asia Square",
    dates: "27 - 30 Nov, 2025",
    media: [
      "https://res.klook.com/image/upload/TCA_KV_for_Klook_Splash_Ad_-_800x1066_jsusdw.webp",
    ],
  },
];
