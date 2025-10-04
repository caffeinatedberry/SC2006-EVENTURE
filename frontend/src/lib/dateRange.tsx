// utils/dateRange.ts
type DateRange = { start: Date; end: Date };

// Parse a date string "YYYY-MM-DD" into a Date anchored at UTC midnight
function parseDateUTC(date: string): Date {
  const [y, m, d] = date.split("-").map((s) => parseInt(s, 10));
  // create Date at UTC midnight
  return new Date(Date.UTC(y, m - 1, d));
}

function addDaysUTC(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function isSameUTCDate(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

function isNextDayUTC(prev: Date, next: Date): boolean {
  const expected = addDaysUTC(prev, 1);
  return isSameUTCDate(expected, next);
}

// Group sorted unique UTC dates into contiguous ranges
function groupContiguousRanges(dates: Date[]): DateRange[] {
  if (dates.length === 0) return [];
  const ranges: DateRange[] = [];
  let rangeStart = dates[0];
  let prev = dates[0];

  for (let i = 1; i < dates.length; i++) {
    const cur = dates[i];
    if (isNextDayUTC(prev, cur)) {
      // extend current range
      prev = cur;
      continue;
    } else {
      ranges.push({ start: rangeStart, end: prev });
      rangeStart = cur;
      prev = cur;
    }
  }
  // push last
  ranges.push({ start: rangeStart, end: prev });
  return ranges;
}

// Format helpers using Intl.DateTimeFormat with UTC timeZone so we don't get local offsets
const MONTH_FULL = new Intl.DateTimeFormat(undefined, {
  month: "long",
  timeZone: "UTC",
});
const MONTH_SHORT = new Intl.DateTimeFormat(undefined, {
  month: "short",
  timeZone: "UTC",
});

function formatDay(d: Date): number {
  return d.getUTCDate();
}
function formatMonthFull(d: Date): string {
  return MONTH_FULL.format(d);
}
function formatMonthShort(d: Date): string {
  return MONTH_SHORT.format(d);
}
function formatYear(d: Date): number {
  return d.getUTCFullYear();
}

/*
Format a single range into a readable string.
Rules:
- Single day: "27 November 2025"
- Same month & year: "27–30 November 2025"  (en-dash)
- Same year but different months: "4 September – 2 November 2025"
- Different years: "30 Dec 2025 – 2 Jan 2026" (years shown on both sides)

Option to toggle shortMonth for compact output like "Nov" instead of "November".
*/
function formatRange(
  range: DateRange,
  opts?: { shortMonth?: boolean }
): string {
  const { start, end } = range;
  const short = opts?.shortMonth ?? false;
  const dayStart = formatDay(start);
  const dayEnd = formatDay(end);
  const monthStartFull = formatMonthFull(start);
  const monthEndFull = formatMonthFull(end);
  const monthStartShort = formatMonthShort(start);
  const monthEndShort = formatMonthShort(end);
  const yearStart = formatYear(start);
  const yearEnd = formatYear(end);

  // single day
  if (isSameUTCDate(start, end)) {
    const month = short ? monthStartShort : monthStartFull;
    return `${dayStart} ${month} ${yearStart}`;
  }

  // same year
  if (yearStart === yearEnd) {
    // same month
    if (start.getUTCMonth() === end.getUTCMonth()) {
      const month = short ? monthStartShort : monthStartFull;
      // 27 – 30 November 2025
      return `${dayStart} – ${dayEnd} ${month} ${yearStart}`;
    } else {
      // different month but same year
      const monthS = short ? monthStartShort : monthStartFull;
      const monthE = short ? monthEndShort : monthEndFull;
      // 4 September – 2 November 2025
      return `${dayStart} ${monthS} – ${dayEnd} ${monthE} ${yearStart}`;
    }
  }

  // different years -> include years on both sides
  const monthS = short ? monthStartShort : monthStartFull;
  const monthE = short ? monthEndShort : monthEndFull;
  return `${dayStart} ${monthS} ${yearStart} – ${dayEnd} ${monthE} ${yearEnd}`;
}

/*
Main exported function: takes in array of "YYYY-MM-DD" strings and returns a readable string
If the input contains disjoint ranges, they are serialized and joined with ", "

e.g. ["2025-11-27","2025-11-28","2025-12-15"] -> 
"27–28 November 2025, 15 December 2025"
*/
export function convertDates(
  datesArray: string[],
  opts?: { shortMonth?: boolean; joinWith?: string }
): string {
  if (!datesArray || datesArray.length === 0) return "";

  // parse -> unique -> sort
  const uniqueTimestamps = Array.from(
    new Set(
    datesArray
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => parseDateUTC(s).getTime())
    )
  ).sort((a, b) => a - b);

  const dates = uniqueTimestamps.map((ts) => new Date(ts));

  const ranges = groupContiguousRanges(dates);

  const pieces = ranges.map((r) =>
    formatRange(r, { shortMonth: opts?.shortMonth })
  );

  const joiner = opts?.joinWith ?? ", ";
  return pieces.join(joiner);
}
