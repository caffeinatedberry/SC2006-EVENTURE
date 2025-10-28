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
