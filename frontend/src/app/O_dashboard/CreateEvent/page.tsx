"use client";

import { cn } from "@/lib/utils";
import React, { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { fetchData } from "@/lib/api";

/* ---------- Types ---------- */
type CreatedEventResponse = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string | null;
  dates: string;
  price_type: "F" | "P";
  status:
    | "DRAFT"
    | "PENDING"
    | "REJECTED"
    | "APPROVED"
    | "UPCOMING"
    | "ONGOING"
    | "PAST"
    | "CANCELLED"
    | "POSTPONED";
  ticket_url: string | null;
  organiser: number | null;
};

/* ---------- Helper using your fetchData ---------- */
async function apiPOST<T>(path: string, body: any, token?: string): Promise<T> {
  const res = await fetchData<T>(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body,
  });
  if (!res.ok) {
    throw new Error(
      (typeof res.error === "object" ? JSON.stringify(res.error) : res.error) ||
        `HTTP ${res.status}`
    );
  }
  return res.data as T;
}

/* ---------- Constants ---------- */
const PRICE_TYPES = [
  { value: "F", label: "Free" },
  { value: "P", label: "Paid" },
] as const;

const VENUE_TYPES = ["ONLINE", "INDOOR", "OUTDOOR", "HYBRID"] as const;
type VenueType = (typeof VENUE_TYPES)[number];

/* ================= Page ================= */
export default function CreateEventPage() {
  const { data: session, status } = useSession();
  const accessToken: string | undefined =
    (session as any)?.accessToken || (session as any)?.user?.accessToken;

  // --- organiser id automatically pulled from session ---
  const organiserId =
    (session as any)?.user?.organiser_id ||
    (session as any)?.user?.id ||
    null;

  // ------- form state -------
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  // tags as CSV (names or slugs; backend will slugify/auto-create)
  const [tagsCsv, setTagsCsv] = useState("");

  // venue free-text
  const [venueName, setVenueName] = useState("");

  // NEW: venue type dropdown
  const [venueType, setVenueType] = useState<VenueType>("ONLINE");

  // dates
  const [datesCsv, setDatesCsv] = useState("");

  const [priceType, setPriceType] = useState<"F" | "P">("F");
  const [ticketUrl, setTicketUrl] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [nonFieldError, setNonFieldError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const cleanedDatesCsv = useMemo(
    () =>
      datesCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .join(","),
    [datesCsv]
  );

  const tagSlugsArray = useMemo(
    () =>
      tagsCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [tagsCsv]
  );

  // Ensure venue type is always included as a tag (lowercased) without duplicates
  const finalTagSlugs = useMemo(() => {
    const vt = venueType.toLowerCase();
    const set = new Set<string>(tagSlugsArray.map((t) => t.toLowerCase()));
    set.add(vt);
    return Array.from(set);
  }, [tagSlugsArray, venueType]);

  /* ---------- Core Submit ---------- */
  async function submitEvent(statusValue: "DRAFT" | "PENDING") {
    setIsSubmitting(true);
    setErrors({});
    setNonFieldError(null);
    setSuccessMsg(null);

    try {
      const fErrs: Record<string, string[]> = {};
      if (!title.trim()) fErrs.title = ["Title is required."];
      if (!cleanedDatesCsv) fErrs.dates = ["At least one date is required."];

      // venue required only when NOT online
      const isOnline = venueType === "ONLINE";
      if (!isOnline && !venueName.trim()) {
        fErrs.venue_name = ["Venue name is required for non-online events."];
      }

      if (Object.keys(fErrs).length) {
        setErrors(fErrs);
        setIsSubmitting(false);
        return;
      }

      const payload: any = {
        title: title.trim(),
        description,
        tag_slugs: finalTagSlugs,      // includes venueType tag automatically
        venue_name: isOnline ? null : venueName.trim() || null, // optional if online
        dates: cleanedDatesCsv,
        price_type: priceType,
        status: statusValue,            // DRAFT or PENDING
        ticket_url: ticketUrl || null,
        organiser: organiserId,         // attach organiser automatically
        published_at: null,             // always null per your requirement
      };

      const created = await apiPOST<CreatedEventResponse>("/events/", payload, accessToken);
      setSuccessMsg(
        `✅ Event ${
          statusValue === "DRAFT" ? "saved as draft" : "submitted"
        } (id=${created.id}).`
      );

      // reset form
      setTitle("");
      setDescription("");
      setTagsCsv("");
      setVenueName("");
      setVenueType("ONLINE");
      setDatesCsv("");
      setPriceType("F");
      setTicketUrl("");
    } catch (err: any) {
      const msg = String(err?.message || "Creation failed!");
      try {
        const parsed = JSON.parse(msg);
        if (parsed && typeof parsed === "object") {
          const fieldErrs: Record<string, string[]> = {};
          for (const [k, v] of Object.entries(parsed)) {
            if (Array.isArray(v)) fieldErrs[k] = v.map(String);
          }
          if (Object.keys(fieldErrs).length) setErrors(fieldErrs);
        }
      } catch {}
      setNonFieldError(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="h-[60vh] grid place-items-center">
        <Loader />
      </div>
    );
  }

  /* ---------- UI ---------- */
  return (
    <div className="mx-auto w-full max-w-2xl rounded-none bg-background p-4 md:rounded-2xl md:p-8 not-lg:px-8 lg:dark:bg-black lg:border border-neutral-200 dark:border-white/[0.1]">
      <h2 className="text-3xl font-semibold text-neutral-800 dark:text-neutral-200">
        Create an Event
      </h2>
      <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-300">
        Save as draft or submit for approval.
      </p>

      <form className="my-8" onSubmit={(e) => e.preventDefault()}>
        {/* Title */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="title">Title *</Label>
          {errors.title && <FieldErrors errors={errors.title} />}
          <Input
            id="title"
            name="title"
            placeholder="The Christmas Atelier 2025"
            type="text"
            disabled={isSubmitting}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </LabelInputContainer>

        {/* Description */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description"
            name="description"
            placeholder="Describe your event..."
            className="w-full rounded-md border px-3 py-2 min-h-28"
            disabled={isSubmitting}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </LabelInputContainer>

        {/* Tags CSV */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="tagsCsv">Extra Tags (comma-separated)</Label>
          <Input
            id="tagsCsv"
            name="tagsCsv"
            placeholder="concert, entertainment"
            type="text"
            disabled={isSubmitting}
            value={tagsCsv}
            onChange={(e) => setTagsCsv(e.target.value)}
          />
        </LabelInputContainer>

        {/* Venue Type */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="venueType">Venue Type</Label>
          <select
            id="venueType"
            name="venueType"
            className="w-full rounded-md border px-3 py-2"
            disabled={isSubmitting}
            value={venueType}
            onChange={(e) => setVenueType(e.target.value as VenueType)}
          >
            {VENUE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t[0] + t.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </LabelInputContainer>

        {/* Venue Name (optional if ONLINE) */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="venueName">
            Venue Name {venueType !== "ONLINE" && <span className="text-destructive">*</span>}
          </Label>
          <Input
            id="venueName"
            name="venueName"
            placeholder={venueType === "ONLINE" ? "Optional for online events" : "e.g. National Stadium"}
            type="text"
            disabled={isSubmitting}
            value={venueName}
            onChange={(e) => setVenueName(e.target.value)}
          />
          {errors.venue_name && <FieldErrors errors={errors.venue_name} />}
          <p className="text-xs opacity-60">
            {venueType === "ONLINE"
              ? "Venue is optional for online events."
              : "Venue is required for in-person events."}
          </p>
        </LabelInputContainer>

        {/* Dates CSV */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="dates">Dates (comma-separated), YYYY-MM-DD</Label>
          {errors.dates && <FieldErrors errors={errors.dates} />}
          <Input
            id="dates"
            name="dates"
            placeholder="2025-11-27, 2025-11-28, 2025-11-29"
            type="text"
            disabled={isSubmitting}
            value={datesCsv}
            onChange={(e) => setDatesCsv(e.target.value)}
          />
        </LabelInputContainer>

        {/* Price Type */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="price_type">Price Type</Label>
          <select
            id="price_type"
            name="price_type"
            className="w-full rounded-md border px-3 py-2"
            disabled={isSubmitting}
            value={priceType}
            onChange={(e) => setPriceType(e.target.value as "F" | "P")}
          >
            {PRICE_TYPES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </LabelInputContainer>

        {/* Ticket URL */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="ticket_url">Ticket URL</Label>
          <Input
            id="ticket_url"
            name="ticket_url"
            placeholder="https://ticketing.example.com/event/123"
            type="url"
            disabled={isSubmitting}
            value={ticketUrl}
            onChange={(e) => setTicketUrl(e.target.value)}
          />
        </LabelInputContainer>

        {/* Messages */}
        {nonFieldError && (
          <p className="mb-4 text-sm text-destructive whitespace-pre-wrap">
            {nonFieldError}
          </p>
        )}
        {successMsg && (
          <p className="mb-4 text-sm text-green-600 whitespace-pre-wrap">
            {successMsg}
          </p>
        )}

        {/* --- ACTION BUTTONS --- */}
        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <button
            type="button"
            onClick={() => submitEvent("DRAFT")}
            disabled={isSubmitting}
            className="w-full rounded-md bg-gray-300 text-black font-medium py-2 hover:opacity-80 transition"
          >
            {isSubmitting ? "Saving..." : "Save as Draft"}
          </button>
          <button
            type="button"
            onClick={() => submitEvent("PENDING")}
            disabled={isSubmitting}
            className="w-full rounded-md bg-accent text-white font-medium py-2 hover:opacity-80 transition"
          >
            {isSubmitting ? "Submitting..." : "Submit Event Proposal"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------- UI helpers ---------- */
const FieldErrors = ({ errors }: { errors: string[] }) => (
  <ul className="absolute right-0 text-xs font-medium text-destructive">
    {errors.map((e, i) => (
      <li key={i}>{e}</li>
    ))}
  </ul>
);

const LabelInputContainer = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div className={cn("flex w-full flex-col space-y-2", className)}>
    {children}
  </div>
);





