"use client";
import React from "react";
import { toast } from "sonner";
import SVG from "@/components/SVG";

type Occurrence = {
  id: number;
  title: string;
  description?: string | null;
  venue?: string | null;
  ticket_url?: string | null;
  occurrenceDate: string; // "YYYY-MM-DD"
  occurrenceTime?: string | null; // "HH:MM:SS" or null/empty
};

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

function escapeICS(text: string | undefined | null) {
  if (!text) return "";
  return String(text)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

function formatDateForICSDateOnly(d: Date) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

function formatDateTimeForICSTime(d: Date) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(
    d.getHours()
  )}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function buildICS(occ: Occurrence, durationHours = 1) {
  const title = escapeICS(occ.title || "Event");
  const description = escapeICS(occ.description || "");
  const location = escapeICS(occ.venue || "");
  const url = escapeICS(occ.ticket_url || "");

  const now = new Date();
  const dtstamp = formatDateTimeForICSTime(now);

  const uid = `eventure-${occ.id}-${occ.occurrenceDate}${
    occ.occurrenceTime ? "-" + occ.occurrenceTime.replace(/:/g, "") : ""
  }-${Date.now()}@eventure`;

  let vevent = "";

  if (!occ.occurrenceTime) {
    // all-day event
    const startDate = new Date(occ.occurrenceDate + "T00:00:00");
    const dtstart = formatDateForICSDateOnly(startDate);
    // DTEND is exclusive for all-day — set to next day
    const dtendObj = new Date(startDate);
    dtendObj.setDate(dtendObj.getDate() + 1);
    const dtend = formatDateForICSDateOnly(dtendObj);

    vevent += "BEGIN:VEVENT\r\n";
    vevent += `UID:${uid}\r\n`;
    vevent += `DTSTAMP:${dtstamp}\r\n`;
    vevent += `DTSTART;VALUE=DATE:${dtstart}\r\n`;
    vevent += `DTEND;VALUE=DATE:${dtend}\r\n`;
    vevent += `SUMMARY:${title}\r\n`;
    if (description) vevent += `DESCRIPTION:${description}\r\n`;
    if (location) vevent += `LOCATION:${location}\r\n`;
    if (url) vevent += `URL:${url}\r\n`;
    vevent += "END:VEVENT\r\n";
  } else {
    // timed event — parse occurrenceDate + occurrenceTime
    // occurrenceDate "YYYY-MM-DD", occurrenceTime "HH:MM:SS" or "HH:MM"
    const [year, month, day] = occ.occurrenceDate
      .split("-")
      .map((p) => parseInt(p, 10));
    const timeParts = (occ.occurrenceTime || "00:00:00")
      .split(":")
      .map((p) => parseInt(p, 10));
    const hour = timeParts[0] || 0;
    const minute = timeParts[1] || 0;
    const second = timeParts[2] || 0;

    // create a local Date in the browser's timezone (floating time)
    const start = new Date(
      year,
      (month || 1) - 1,
      day || 1,
      hour,
      minute,
      second
    );
    const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);

    const dtstart = formatDateTimeForICSTime(start);
    const dtend = formatDateTimeForICSTime(end);

    vevent += "BEGIN:VEVENT\r\n";
    vevent += `UID:${uid}\r\n`;
    vevent += `DTSTAMP:${dtstamp}\r\n`;
    // floating times (no timezone spec) so calendar will interpret in user's local zone
    vevent += `DTSTART:${dtstart}\r\n`;
    vevent += `DTEND:${dtend}\r\n`;
    vevent += `SUMMARY:${title}\r\n`;
    if (description) vevent += `DESCRIPTION:${description}\r\n`;
    if (location) vevent += `LOCATION:${location}\r\n`;
    if (url) vevent += `URL:${url}\r\n`;
    vevent += "END:VEVENT\r\n";
  }

  const ics =
    "BEGIN:VCALENDAR\r\n" +
    "VERSION:2.0\r\n" +
    "PRODID:-//Eventure//EN\r\n" +
    "CALSCALE:GREGORIAN\r\n" +
    vevent +
    "END:VCALENDAR\r\n";

  return ics;
}

export function ExportToCalendarButton({
  occurrence,
}: {
  occurrence: Occurrence;
}) {
  const handleExport = React.useCallback(() => {
    try {
      const ics = buildICS(occurrence);
      const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const fileTitleSafe = (occurrence.title || "event")
        .replace(/[^a-z0-9_\-]/gi, "-")
        .toLowerCase();
      const filename = `${fileTitleSafe}-${occurrence.occurrenceDate}.ics`;

      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (typeof window !== "undefined") {
        try {
          (window as any).navigator?.vibrate?.(50);
        } catch (e) {}
      }
      toast.success("🗓️ Calendar file downloaded!");
    } catch (err: any) {
      console.error("Export to calendar failed", err);
      toast.error("⚠️ Failed to export calendar! Please try again.");
    }
  }, [occurrence]);

  return (
    <button
      type="button"
      onClick={handleExport}
      className="block text-center border border-neutral-200 dark:border-neutral-700 bg-transparent hover:bg-neutral-200 active:bg-neutral-200 dark:hover:bg-neutral-700 dark:active:bg-neutral-700 transition-all rounded-lg py-3 mt-4 font-light"
      title="Export to calendar"
    >
      <div className="flex items-center justify-center gap-2">
        <SVG
          icon={"calendar"}
          className="h-4 w-4 stroke-foreground stroke-[1.5]"
        />
        <span className="leading-none">Export to Calendar</span>
      </div>
    </button>
  );
}
