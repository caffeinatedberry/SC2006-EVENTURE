"use client";
import SVG from "@/components/SVG";
import { useCallback } from "react";
import { fetchData } from "@/lib/api";
import { useApi } from "@/lib/apiAuth";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { Oops } from "@/components/ui/Oops";
import { useSession } from "next-auth/react";
import { Loader } from "@/components/ui/Loader";
import { CardStack } from "@/components/CardStack";
import { useInfiniteQuery } from "@tanstack/react-query";


export type EventApiResponse = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string;
  dates: string; // comma-separated string from backend
  media: { id: number; url: string; alt_text: string }[];
  price_type: string;
  ticket_url: string | null;
  organiser: string | null;
};

export type Card = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string;
  dates: string[];
  media: string[];
  price_type: string;
  ticket_url: string | null;
  organiser: string | null;
};

type EventFeedPage = {
  cards: Card[];
  nextPage?: number;
  raw: any;
}

// fetch a page from the backend (pageParam is the page number)
async function fetchEventsPage({
  pageParam = 1,
  api = fetchData
}): Promise<EventFeedPage> {
  const res = await api<{ results: EventApiResponse[]; next?: string }>(
    `/event_feed/?page=${pageParam}`
  );
  if (!res.ok) {
    throw new Error(res.error?.detail || `HTTP ${res.status}`);
  }

  const cards = (res.data!.results || []).map((event) => ({
    id: event.id,
    title: event.title,
    description: event.description,
    tags: event.tags,
    venue: event.venue,
    dates: event.dates ? event.dates.split(",").filter(Boolean) : [],
    media: (event.media || []).map((m) => (m ? m.url : "")),
    price_type: event.price_type,
    ticket_url: event.ticket_url ?? null,
    organiser: event.organiser ?? null,
  }));

  // Extract next page number from the 'next' URL, if it exists
  let nextPage: number | undefined;
  if (res.data!.next) {
    const url = new URL(res.data!.next);
    const page = url.searchParams.get("page");
    nextPage = page ? parseInt(page, 10) : pageParam + 1;
  }
  return { cards, nextPage, raw: res.data };
}

export default function Home() {
  const api = useApi();
  const { data: session, status } = useSession();
  const userId = session?.user.id ?? null;

  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isRefetching,
    refetch,
  } = useInfiniteQuery<EventFeedPage, Error>({
    queryKey: ["event_feed", userId],
    queryFn: ({ pageParam }) => fetchEventsPage({ pageParam, api }),
    getNextPageParam: (lastPage) => lastPage.nextPage, // undefined = no more pages
    initialPageParam: 1,
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: status !== "loading",
  });

  // flatten the pages into one array
  const cards = data?.pages.flatMap((p) => p.cards) ?? [];

  // Handle CardStack reporting back the number of remaining cards
  const handlePreload = useCallback((remainingCards: number) => {
    if (remainingCards <= 2 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage().catch((e) => {
        console.error("Failed to fetch next page:", e);
      });
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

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
          {isLoading || status === "loading" ? (
            <div className="h-full flex justify-center items-center">
              <Loader />
            </div>
          ) : isError ? (
            <Oops
              onRetry={() => refetch()}
              isRetrying={isRefetching}
              details={error?.message}
            />
          ) : (
            <>
              {/* empty state rendered behind CardStack */}
              <div className="absolute px-8 z-0">
                <div className="mx-auto h-24 w-24 mb-6">
                  <SVG icon={"cards"} className={"stroke-neutral-500"} />
                </div>
                <h3 className="mb-2 text-lg font-semibold">
                  You have swiped through all events.
                </h3>
                <p className="mb-6 text-md max-w-md opacity-50">
                  Check back again later for new events!
                </p>
              </div>
              {/* pass handlePreload handler to preload cards before it runs out */}
              <CardStack items={cards} handlePreload={handlePreload} />
            </>
          )}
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
export const CARDS = [
  {
    id: 0,
    title: "Halloween Horror Nights 13",
    description:
      "This year’s Halloween special unfolds in three thrilling chapters, each more terrifying and unforgettable than the last. Dare to see if you survive the night!",
    tags: [
      "entertainment",
      "seasonal",
      "halloween",
      "social",
      "horror",
      "in_person",
      "outdoor",
    ],
    venue: "Universal Studios Singapore, Sentosa Gateway",
    dates: [
      "2025-10-09",
      "2025-10-10",
      "2025-10-11",
      "2025-10-16",
      "2025-10-17",
      "2025-10-18",
      "2025-10-19",
      "2025-10-23",
      "2025-10-24",
      "2025-10-25",
      "2025-10-26",
      "2025-10-30",
      "2025-10-31",
      "2025-11-01",
    ],
    media: [
      "https://media.universalparksusa.com/wp-content/uploads/2025/08/Chainsaw-Man-The-Chaos-key-art-HHN-at-USH-2025.jpg",
    ],
  },
  {
    id: 1,
    title: "BLACKPINK World Tour, Singapore",
    description:
      "Global icons BLACKPINK announced the highly anticipated Asia leg of their WORLD TOUR <DEADLINE>, set to launch this fall. Promoted by Live Nation, the newly added dates kick off Saturday, October 18 in Kaohsiung at Kaohsiung National Stadium and include multi-night runs in Bangkok, Jakarta, Manila, and Singapore, before concluding with back-to-back shows at Kai Tak Stadium in Hong Kong in January 2026.\n\nThe Asia leg follows BLACKPINK’s stadium tour across North America, Europe, and the UK this summer. The WORLD TOUR <DEADLINE> marks the group’s first headline trek since their historic Born Pink World Tour (2022–2023), which became the highest-grossing tour by a girl group and drew over 1.8 million fans worldwide. With their powerful live shows and record-breaking milestones, BLACKPINK continues to redefine what global success looks like in pop. The group also remains the most-subscribed artist on YouTube, with over 98.8 million subscribers.",
    tags: ["concert", "entertainment", "social", "in_person", "indoor"],
    venue: "National Stadium",
    dates: ["2025-11-29", "2025-11-30"],
    media: [
      "https://res.klook.com/image/upload/v1749625194/dbdfb6buwsnxhvernffx.jpg",
    ],
  },
  {
    id: 2,
    title: "The Christmas Atelier 2025",
    description:
      "Step into Singapore’s favourite holiday market - The Christmas Atelier, curated by The Atelier & Co. This highly anticipated annual event brings together over 100 artisanal brands, offering the finest in fashion, beauty, lifestyle, home, and gourmet delights. Prepare for a day of exquisite shopping, immersive experiences, and festive photo opportunities, all set within a magical Christmas wonderland brought to life by The Floral Atelier’s signature large-scale styling artistry.\n\nThis year’s decorative theme for The Christmas Atelier is Candy Emporium. Asia Square will be transformed into a whimsical wonderland filled with vibrant colours, decadent treats, and irresistible holiday charm. The Christmas Atelier is more than a fair - it’s the ultimate celebration of the art of giving. Whether you’re looking for the perfect gift, an afternoon of festive indulgence, or simply to immerse yourself in the season’s magic, this is the event to mark on your calendar.\n\nDon’t miss the chance to experience Singapore’s most anticipated holiday market. Join us at The Christmas Atelier and make this festive season truly unforgettable. 🎄🛍️🎁✨",
    tags: ["market", "seasonal", "festive", "christmas", "in_person", "indoor"],
    venue: "The Cube, Asia Square",
    dates: ["2025-11-27", "2025-11-28", "2025-11-29", "2025-11-30"],
    media: [
      "https://res.klook.com/image/upload/TCA_KV_for_Klook_Splash_Ad_-_800x1066_jsusdw.webp",
    ],
  },
];
