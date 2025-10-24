"use client";
import { useApi } from "@/lib/apiAuth";
import type { Card } from "@/app/page";
import { EventApiResponse } from "@/app/page";
import { convertDates } from "@/lib/dateRange";
import { Loader } from "@/components/ui/Loader";
import { useQuery } from "@tanstack/react-query";
import SVG from "@/components/SVG";
import { useState } from "react";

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

  // Helper: determine event status
  const getStatus = (dates: string[]) => {
    const now = new Date();
    const start = new Date(dates[0]);
    const end = new Date(dates[dates.length - 1]);

    if (now < start) return "Upcoming";
    if (now > end) return "Past";
    return "Ongoing";
  };

  const {
    data: cards,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<Card[], Error>({
    queryKey: ["saved_events"],
    queryFn: () => fetchEvents(api),
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: true,
  });

  // Sort events chronologically
  const sortedCards = [...(cards ?? [])].sort(
    (a, b) => new Date(a.dates[0]).getTime() - new Date(b.dates[0]).getTime()
  );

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
      ) : sortedCards.length === 0 ? (
        <div className="flex flex-col items-center justify-center justify-self-center px-6 text-center">
          <div className="mx-auto h-24 w-24 mb-6">
            <SVG icon={"saved"} className={"fill-foreground opacity-50"} />
          </div>
          <h3 className="mb-2 text-lg font-semibold">
            You haven't saved any events yet.
          </h3>
          <p className="mb-6 text-md max-w-md opacity-50">
            Start saving events you love to keep track of them and revisit later!
          </p>
        </div>
      ) : (
        <ol className="relative border-s border-gray-200 dark:border-gray-700">
          {sortedCards.map((card, index) => {
            const status = getStatus(card.dates);
            const sameDateAsPrev =
              index > 0 && sortedCards[index - 1].dates[0] === card.dates[0];
            return (
              <Card
                key={card.id}
                {...card}
                status={status}
                sameDate={sameDateAsPrev}
              />
            );
          })}
        </ol>
      )}
    </div>
  );
}

// ------------------- Card Component -------------------

const Card = ({
  id,
  title,
  description,
  tags,
  venue,
  dates,
  media,
  status,
  sameDate,
}: {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string;
  dates: string[];
  media: string[];
  status: string;
  sameDate: boolean;
}) => {
  return (
    <li
      className={`ms-2 px-4 flex flex-col justify-between ${
        sameDate ? "mb-4" : "mb-12"
      }`}
    >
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

        <p
          className={`text-sm font-medium mb-1 ${
            status === "Upcoming"
              ? "text-green-600"
              : status === "Ongoing"
              ? "text-yellow-600"
              : "text-gray-500"
          }`}
        >
          {status}
        </p>

        <p className="mb-2 text-sm text-gray-500 italic">📍 {venue}</p>

        <p className="mb-4 text-base font-normal text-gray-500 dark:text-gray-400">
          {description}
        </p>

        <div className="flex flex-wrap gap-2 mb-3">
          {tags.map((tag, i) => (
            <span
              key={i}
              className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-lg"
            >
              #{tag}
            </span>
          ))}
        </div>

        <a
          href="#"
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
