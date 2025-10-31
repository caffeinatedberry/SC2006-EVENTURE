"use client";
import SVG from "@/components/SVG";
import { fetchData } from "@/lib/api";
import { useApi } from "@/lib/apiAuth";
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
  times: string; // comma-separated string from backend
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
  times: string[];
  media: string[];
  price_type: string;
  ticket_url: string | null;
  organiser: string | null;
};

export type EventFeedPage = {
  cards: Card[];
  nextPage?: number;
  raw: any;
};

// fetch a page from the backend (pageParam is the page number)
async function fetchEventsPage({
  pageParam = 1,
  api = fetchData,
}): Promise<EventFeedPage> {
  const res = await api<{ results: EventApiResponse[]; next?: string }>(
    `/event_feed/?page=${pageParam}`
  );
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error(`${res.status}`);
    }
    throw new Error(res.error?.detail || `HTTP ${res.status}`);
  }

  const cards = (res.data!.results || []).map((event) => ({
    id: event.id,
    title: event.title,
    description: event.description,
    tags: event.tags,
    venue: event.venue,
    dates: event.dates ? event.dates.split(",").filter(Boolean) : [],
    times: event.times ? event.times.split(",").filter(Boolean) : [],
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

  const { data, isLoading, isError, error, isRefetching, refetch } =
    useInfiniteQuery<EventFeedPage, Error>({
      queryKey: ["event_feed", userId],
      queryFn: () => fetchEventsPage({ api }),
      getNextPageParam: (lastPage) => lastPage.nextPage, // undefined = no more pages
      initialPageParam: 1,
      staleTime: 60_000,
      retry: 1,
      refetchOnMount: "always",
      enabled: status !== "loading",
    });

  // flatten the pages into one array
  const cards = data?.pages.flatMap((p) => p.cards) ?? [];
  return (
    <>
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
          {status === "unauthenticated" ? (
            <div className="absolute px-8 z-0">
              <div className="mx-auto h-24 w-24 mb-6">
                <SVG icon={"cards"} className={"stroke-neutral-500"} />
              </div>
              <h3 className="mb-2 text-lg font-semibold">
                Join Eventure to discover more events!
              </h3>
            </div>
          ) : (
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
          )}
          <CardStack items={cards} query="event_feed" />
        </>
      )}
    </>
  );
}
