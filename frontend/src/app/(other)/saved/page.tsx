"use client";
import { useApi } from "@/lib/apiAuth";
import type { Card } from "@/app/page";
import { EventApiResponse } from "@/app/page";
import { convertDates } from "@/lib/dateRange";
import { Loader } from "@/components/ui/Loader";
import { useQuery } from "@tanstack/react-query";
import SVG from "@/components/SVG";

async function fetchEvents(api: ReturnType<typeof useApi>): Promise<Card[]> {
  const res = await api<{ results: EventApiResponse[] }>(
    "/saved_events/events/"
  );
  if (!res.ok) {
    throw new Error(res.error?.detail || `HTTP ${res.status}`);
  }

  return res.data!.results.map((event) => ({
    id: event.id,
    title: event.title,
    description: event.description,
    tags: event.tags,
    venue: event.venue,
    dates: event.dates ? event.dates.split(",").filter(Boolean) : [],
    media: (event.media || []).map((m) => (m ? m.url : "")),
  }));
}

export default function Timeline() {
  const api = useApi();
  const {
    data: cards,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<Card[], Error>({
    queryKey: ["saved_events"], // query key
    queryFn: () => fetchEvents(api), // fetcher
    staleTime: 60_000, // keep fresh for 60s
    retry: 1,
    refetchOnWindowFocus: true,
  });

  return (
    <div className="px-4 text-left h-full grid">
      {isLoading ? (
        <div className="h-full flex justify-center items-center">
          <Loader />
        </div>
      ) : isError ? (
        <div className="text-destructive p-4">
          Failed to load events: {error?.message}
          <div className="mt-2">
            <button
              onClick={() => refetch()}
              className="px-3 py-1 rounded bg-accent text-white"
            >
              Retry
            </button>
          </div>
        </div>
      ) : cards && cards.length === 0 ? (
        <div className="flex flex-col items-center justify-center justify-self-center px-6 text-center">
          <div className="mx-auto h-24 w-24 mb-6">
            <SVG icon={"saved"} className={"fill-foreground opacity-50"} />
          </div>
          <h3 className="mb-2 text-lg font-semibold">
            You haven't saved any events yet.
          </h3>
          <p className="mb-6 text-md max-w-md opacity-50">
            Start saving events you love to keep track of them and revisit
            later!
          </p>
        </div>
      ) : (
        <ol className="relative border-s border-gray-200 dark:border-gray-700">
          {[...(cards ?? [])].map((card) => {
            return <Card key={card.id} {...card} />;
          })}
        </ol>
      )}
    </div>
  );
}

const Card = ({
  id,
  title,
  description,
  tags,
  venue,
  dates,
  media,
}: {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string;
  dates: string[];
  media: string[];
}) => {
  return (
    <li className="mb-12 ms-2 px-4 flex flex-col justify-between">
      <div className="absolute w-3 h-3 bg-gray-200 rounded-full -start-1.5 border border-white dark:border-gray-900 dark:bg-gray-700"></div>
      <time className="my-1 pb-4 font-semibold leading-none -mt-0.5">
        {convertDates([dates[0]], { shortMonth: true })
          .split(" ")
          .slice(0, 2)
          .join(" ")}
      </time>
      <div className="p-4 rounded-3xl border border-neutral-200 dark:border-white/[0.1]">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>
        <p className="mb-4 text-base font-normal text-gray-500 dark:text-gray-400">
          {description}
        </p>
        <a
          href=""
          className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-900 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-blue-700 focus:z-10 focus:ring-4 focus:outline-none focus:ring-gray-100 focus:text-blue-700 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600 dark:hover:text-white dark:hover:bg-gray-700 dark:focus:ring-gray-700"
        >
          Read more{" "}
          <svg
            className="w-3 h-3 ms-2 rtl:rotate-180"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 14 10"
          >
            <path
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M1 5h12m0 0L9 1m4 4L9 9"
            />
          </svg>
        </a>
      </div>
    </li>
  );
};
