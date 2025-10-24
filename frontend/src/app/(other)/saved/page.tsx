"use client";
import { useEffect, useState } from "react";
import { EventApiResponse } from "@/app/page";
import { convertDates } from "@/lib/dateRange";
import { Loader } from "@/components/ui/Loader";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

type Card = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string;
  dates: string[];
  media: string[];
};

export default function Timeline() {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);

  // Helper: determine event status
  const getStatus = (dates: string[]) => {
    const now = new Date();
    const start = new Date(dates[0]);
    const end = new Date(dates[dates.length - 1]);

    if (now < start) return "Upcoming";
    if (now > end) return "Past";
    return "Ongoing";
  };

  useEffect(() => {
    async function fetchEvents() {
      try {
        const res = await fetch(`${API_BASE_URL}/events/`, {
          next: { revalidate: 60 },
        });
        const data = await res.json();

        // Convert backend data to frontend format
        const formatted: Card[] = data.results.map((event: EventApiResponse) => ({
          id: event.id,
          title: event.title,
          description: event.description,
          tags: event.tags,
          venue: event.venue,
          dates: event.dates.split(",").filter(Boolean),
          media: event.media.map((m) => m.url),
        }));

        // Sort events chronologically (earliest first)
        formatted.sort(
          (a, b) =>
            new Date(a.dates[0]).getTime() - new Date(b.dates[0]).getTime()
        );

        setCards(formatted);
      } catch (err) {
        console.error("Failed to fetch events:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchEvents();
  }, []);

  // Render
  return (
    <div className="px-4 text-left">
      {loading ? (
        <div className="h-full flex justify-center items-center">
          <Loader />
        </div>
      ) : (
        <ol className="relative border-s border-gray-200 dark:border-gray-700">
          {cards.map((card, index) => {
            const status = getStatus(card.dates);
            const sameDateAsPrev =
              index > 0 && cards[index - 1].dates[0] === card.dates[0];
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

      {/* Date */}
      <time className="my-1 pb-4 font-semibold leading-none -mt-0.5">
        {convertDates([dates[0]], { shortMonth: true })
          .split(" ")
          .slice(0, 2)
          .join(" ")}
      </time>

      {/* Card Body */}
      <div className="p-4 rounded-3xl border border-neutral-200 dark:border-white/[0.1]">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>

        {/* Status */}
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

        {/* Tags */}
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

        {/* Button */}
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
