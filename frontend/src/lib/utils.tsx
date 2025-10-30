import { ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatDate = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-SG", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

export function isDateInCurrentYear(date: string): boolean {
  if (!date) return false;
  const d = new Date(date);
  return (
    !Number.isNaN(d.getTime()) && d.getFullYear() === new Date().getFullYear()
  );
}

export const getStatusTheme = (status: "upcoming" | "ongoing" | "past") => {
  const active = "bg-neutral-200 dark:bg-neutral-700 text-foreground border-neutral-200 dark:border-neutral-700";
  const inactive = "border-neutral-200 dark:border-neutral-700 bg-transparent text-neutral-500";

  const themes = {
    upcoming: {
      btnActive: `${active}`,
      btnInactive: `${inactive}`,
      badgeText: "text-green-600 dark:text-green-500",
    },
    ongoing: {
      btnActive: `${active}`,
      btnInactive: `${inactive}`,
      badgeText: "text-yellow-600 dark:text-yellow-500",
    },
    past: {
      btnActive: `${active}`,
      btnInactive: `${inactive}`,
      badgeText: "text-gray-500 dark:text-gray-400",
    },
  } as const;

  return (themes as any)[status] ?? themes.past;
};
