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

export const getNotifTheme = (type: NotificationType) => {
  const themes = {
    REMINDER: {
      bg: "bg-yellow-50 dark:bg-yellow-800",
      icon: "bell-ring",
      iconStyle: "stroke-yellow-800 dark:stroke-yellow-50",
    },
    EVENT_UPDATED: {
      bg: "bg-green-50 dark:bg-green-800",
      icon: "sync",
      iconStyle: "stroke-green-800 dark:stroke-green-50",
    },
    EVENT_CANCELLED: {
      bg: "bg-red-50 dark:bg-red-800",
      icon: "cancel",
      iconStyle: "stroke-red-800 dark:stroke-red-50",
    },
    EVENT_POSTPONED: {
      bg: "bg-purple-50 dark:bg-purple-800",
      icon: "calendar",
      iconStyle: "stroke-purple-800 dark:stroke-purple-50",
    },
    SYSTEM: {
      bg: "bg-neutral-50 dark:bg-neutral-800",
      icon: "server",
      iconStyle: "stroke-neutral-800 dark:stroke-neutral-50",
    },
  } as const;

  return (themes as any)[type] ?? themes.SYSTEM;
};

// utility function to format time label for notifications
export function formatNotificationTime(
  input: string | Date | number,
  opts: {
    locale?: string;
    now?: Date;
  } = {}
): string {
  const locale = opts.locale ?? "en-SG";
  const now = opts.now ? new Date(opts.now) : new Date();
  const d = input instanceof Date ? input : new Date(input);

  if (Number.isNaN(d.getTime())) return "";

  const diffMs = now.getTime() - d.getTime();
  const diffSec = Math.round(diffMs / 1000);
  const diffMin = Math.round(diffSec / 60);
  const diffHour = Math.round(diffMin / 60);

  // helper for `HH:MM` 24-hour format
  const timeStr = d.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  
  const startOf = (dt: Date) => {
    const s = new Date(dt);
    s.setHours(0, 0, 0, 0);
    return s;
  };
  const daysBetween = Math.floor(
    (startOf(now).getTime() - startOf(d).getTime()) / (24 * 60 * 60 * 1000)
  );
  
  // less than 60 seconds ago
  if (diffSec < 60) return "Just now";
  // less than 60 minutes ago
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? "" : "s"} ago`;
  // less than 24 hours ago
  if (diffHour < 24) return `${diffHour} hour${diffHour === 1 ? "" : "s"} ago`;
  // yesterday
  if (daysBetween === 1) return `Yesterday at ${timeStr}`;
  // further back than yesterday, show year if within same year
  const sameYear = now.getFullYear() === d.getFullYear();
  const dayMonth = d.toLocaleDateString(locale, { day: "2-digit", month: "short" });

  return `${dayMonth}${sameYear ? "" : ` ${d.getFullYear()}`} at ${timeStr}`;
};

export function getUrl(url: string) {
  if (!url.includes("localhost:3000")) return url;
  if (typeof window === "undefined") return url;
  try {
    const hostname = window.location.hostname;
    return url.replace(/localhost/g, hostname);
  } catch {
    return url;
  }
}
