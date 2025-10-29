// app/requests/page.tsx
"use client";

type RequestCard = {
  id: number;
  title: string;
  blurb: string;
  venue: string;
  dateRange: string;
  avatarText?: string;
};

const MOCK: RequestCard[] = [
  {
    id: 1,
    title: "USS Halloween Horror Nights 13",
    blurb:
      "Halloween Horror Nights (HHN) is Universal’s after-dark mega-event where the parks transform into a maze of…",
    venue: "ABC Avenue, Sentosa",
    dateRange: "26 Sep - 1 Nov, 2025",
    avatarText: "S",
  },
  {
    id: 2,
    title: "USS Halloween Horror Nights 13",
    blurb:
      "Universal’s after-dark mega-event where the parks transform into a maze of…",
    venue: "ABC Avenue, Sentosa",
    dateRange: "26 Sep - 1 Nov, 2025",
    avatarText: "S",
  },
  {
    id: 3,
    title: "USS Halloween Horror Nights 13",
    blurb:
      "Universal’s after-dark mega-event where the parks transform into a maze of…",
    venue: "ABC Avenue, Sentosa",
    dateRange: "26 Sep - 1 Nov, 2025",
    avatarText: "S",
  },
  {
    id: 4,
    title: "USS Halloween Horror Nights 13",
    blurb:
      "Universal’s after-dark mega-event where the parks transform into a maze of…",
    venue: "ABC Avenue, Sentosa",
    dateRange: "26 Sep - 1 Nov, 2025",
    avatarText: "S",
  },
];

export default function RequestsPage() {
  return (
    <main className="min-h-dvh w-full bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
      <section className="w-full px-4 sm:px-6 lg:px-8 py-8 max-w-screen-xl mx-auto">
        <h1 className="text-center text-2xl font-semibold tracking-tight">
          Pending Event Requests
        </h1>

        {/* 1 col on mobile, 2 cols on tablet/desktop */}
        <div className="mt-8 grid gap-6 sm:gap-8 grid-cols-1 md:grid-cols-2">
          {MOCK.map((item) => (
            <Card key={item.id} {...item} />
          ))}
        </div>
      </section>
    </main>
  );
}

function Card({ title, blurb, venue, dateRange, avatarText = "S" }: RequestCard) {
  return (
    <article className="rounded-3xl border border-zinc-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-800">
      <div className="p-5 sm:p-6">
        {/* header */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-100">
            {avatarText}
          </div>
          <h2 className="text-base font-semibold sm:text-lg">{title}</h2>
        </div>

        {/* blurb */}
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 sm:mt-4 sm:text-base">
          {blurb}
        </p>

        {/* meta (icons inlined to avoid TS typing issues) */}
        <div className="mt-3 space-y-2 sm:mt-4 text-sm text-zinc-600 dark:text-zinc-300">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 opacity-80" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5Z" />
            </svg>
            <span className="line-clamp-1">{venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 opacity-80" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 2h10a2 2 0 0 1 2 2v1H5V4a2 2 0 0 1 2-2Zm12 7H5v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9ZM7 0a4 4 0 0 0-4 4v16a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4V4a4 4 0 0 0-4-4H7Z" />
            </svg>
            <span className="line-clamp-1">{dateRange}</span>
          </div>
        </div>

        {/* button */}
        <button
          type="button"
          className="mt-4 w-full rounded-xl bg-zinc-400 px-4 py-2 text-center text-xs font-semibold text-white hover:bg-zinc-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-300 disabled:opacity-50 dark:bg-zinc-600 dark:hover:bg-zinc-500 dark:focus-visible:ring-zinc-700 sm:mt-5 sm:text-sm"
        >
          More Info
        </button>
      </div>
    </article>
  );
}
