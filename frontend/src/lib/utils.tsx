import { ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const equalDate = (d1: Date, d2: Date) => {
  return (
    d2.getDate() === d1.getDate() &&
    d2.getMonth() === d1.getMonth() &&
    d2.getFullYear() === d1.getFullYear()
  );
};

export const formatDate = (iso?: string) => {
  if (!iso) return "";
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const isoDate = new Date(iso);

  if (equalDate(today, isoDate)) return "today";
  if (equalDate(tomorrow, isoDate)) return "tomorrow";

  const dateStr = isoDate.toLocaleDateString("en-SG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  return dateStr;
}
  
export const formatTime = (dateIso: string, timeStr: string) => {
  if (!timeStr || timeStr === "00:00:00") return "All-day";
  try {
    const dt = new Date(`${dateIso}T${timeStr}`);
    if (isNaN(dt.getTime())) {
      const dt2 = new Date(`${dateIso}T${timeStr}:00`);
      if (!isNaN(dt2.getTime())) {
        return dt2.toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        });
      }
      return timeStr;
    }
    return dt.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return timeStr;
  }
};

// utility function to parse date + time to timestamp
export function parseOccurrenceTimestamp(dateStr: string, timeStr?: string): number {
  const defaultTime = "00:00:00";
  let t = (timeStr || "").trim();
  if (!t) t = defaultTime;

  // convert 'HH:MM' to 'HH:MM:00'
  if (/^\d{1,2}:\d{2}$/.test(t)) t = `${t}:00`;

  if (!/^\d{1,2}:\d{2}:\d{2}$/.test(t)) t = defaultTime;

  const iso = `${dateStr}T${t}`;

  const dt = new Date(iso);
  if (isNaN(dt.getTime())) {
    const dt2 = new Date(`${dateStr}T00:00:00`);
    return isNaN(dt2.getTime()) ? 0 : dt2.getTime();
  }
  return dt.getTime();
}

// utility function to determine event status for a single occurrence date
export function getStatusForOccurrence(occurrenceDate: string, occurrenceTime?: string) {
  const now = new Date;
  now.setHours(0, 0, 0, 0);
  const occ = parseOccurrenceTimestamp(occurrenceDate, occurrenceTime);

  if (now.getTime() < occ) return "upcoming";
  if (now.getTime() > occ) return "past";
  return "ongoing";
};

// utility function to determine if the given date is in current year
export function isDateInCurrentYear(date: string): boolean {
  if (!date) return false;
  const d = new Date(date);
  return (
    !Number.isNaN(d.getTime()) && d.getFullYear() === new Date().getFullYear()
  );
}

export const getStatusTheme = (status: "upcoming" | "ongoing" | "past") => {
  const active =
    "bg-neutral-200 dark:bg-neutral-700 text-foreground border-neutral-200 dark:border-neutral-700";
  const inactive =
    "border-neutral-200 dark:border-neutral-700 bg-transparent text-neutral-500";

  const themes = {
    upcoming: {
      btnActive: `${active}`,
      btnInactive: `${inactive}`,
      badgeText: "text-green-600 dark:text-green-500 bg-green-600/10",
    },
    ongoing: {
      btnActive: `${active}`,
      btnInactive: `${inactive}`,
      badgeText: "text-yellow-600 dark:text-yellow-500 bg-yellow-500/10",
    },
    past: {
      btnActive: `${active}`,
      btnInactive: `${inactive}`,
      badgeText: "text-gray-500 dark:text-gray-400 bg-gray-400/10",
    },
  } as const;

  return (themes as any)[status] ?? themes.past;
};
