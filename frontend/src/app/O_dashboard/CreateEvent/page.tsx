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

const STATUSES = [
  "DRAFT",
  "PENDING",
  "REJECTED",
  "APPROVED",
  "UPCOMING",
  "ONGOING",
  "PAST",
  "CANCELLED",
  "POSTPONED",
] as const;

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
  const [tagsCsv, setTagsCsv] = useState("");
  const [venueName, setVenueName] = useState("");
  const [datesCsv, setDatesCsv] = useState("");
  const [priceType, setPriceType] = useState<"F" | "P">("F");
  const [statusVal, setStatusVal] = useState<(typeof STATUSES)[number]>("DRAFT");
  const [ticketUrl, setTicketUrl] = useState("");
  const [publishedAt, setPublishedAt] = useState<string>("");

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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    setErrors({});
    setNonFieldError(null);
    setSuccessMsg(null);

    try {
      const fErrs: Record<string, string[]> = {};
      if (!title.trim()) fErrs.title = ["Title is required."];
      if (!cleanedDatesCsv) fErrs.dates = ["At least one date is required."];
      if (Object.keys(fErrs).length) {
        setErrors(fErrs);
        setIsSubmitting(false);
        return;
      }

      // automatically include organiser id
      const payload: any = {
        title: title.trim(),
        description,
        tag_slugs: tagSlugsArray,
        venue_name: venueName.trim() || null,
        dates: cleanedDatesCsv,
        price_type: priceType,
        status: statusVal,
        ticket_url: ticketUrl || null,
        organiser: organiserId, // ✅ automatically added
      };

      if (publishedAt) payload.published_at = new Date(publishedAt).toISOString();

      const created = await apiPOST<CreatedEventResponse>("/events/", payload, accessToken);
      setSuccessMsg(`✅ Event created (id=${created.id}). You can now add images.`);

      // reset form
      setTitle("");
      setDescription("");
      setTagsCsv("");
      setVenueName("");
      setDatesCsv("");
      setPriceType("F");
      setStatusVal("DRAFT");
      setTicketUrl("");
      setPublishedAt("");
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

  return (
    <div className="mx-auto w-full max-w-2xl rounded-none bg-background p-4 md:rounded-2xl md:p-8 not-lg:px-8 lg:dark:bg-black lg:border border-neutral-200 dark:border-white/[0.1]">
      <h2 className="text-3xl font-semibold text-neutral-800 dark:text-neutral-200">
        Create an Event
      </h2>
      <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-300">
        Fill in the event details. Tags and venue can be created on the fly.
      </p>

      <form className="my-8" onSubmit={handleSubmit}>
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
          <Label htmlFor="tagsCsv">Tags (comma-separated)</Label>
          <Input
            id="tagsCsv"
            name="tagsCsv"
            placeholder="concert, entertainment, indoor"
            type="text"
            disabled={isSubmitting}
            value={tagsCsv}
            onChange={(e) => setTagsCsv(e.target.value)}
          />
          <p className="text-xs opacity-60">
            Enter tag names or slugs. They’ll be slugified and created if needed.
          </p>
        </LabelInputContainer>

        {/* Venue free-text */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="venueName">Venue</Label>
          <Input
            id="venueName"
            name="venueName"
            placeholder="National Stadium"
            type="text"
            disabled={isSubmitting}
            value={venueName}
            onChange={(e) => setVenueName(e.target.value)}
          />
          <p className="text-xs opacity-60">
            Type a venue name. It’ll be created if it doesn’t exist.
          </p>
        </LabelInputContainer>

        {/* Dates CSV */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="dates">Dates (comma-separated)</Label>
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

        {/* Price Type + Status */}
        <div className="mb-4 flex flex-col space-y-2 md:flex-row md:space-y-0 md:space-x-2">
          <LabelInputContainer>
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

          <LabelInputContainer>
            <Label htmlFor="status">Status</Label>
            <select
              id="status"
              name="status"
              className="w-full rounded-md border px-3 py-2"
              disabled={isSubmitting}
              value={statusVal}
              onChange={(e) => setStatusVal(e.target.value as typeof statusVal)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </LabelInputContainer>
        </div>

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

        {/* Published at */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="published_at">Publish at (optional)</Label>
          <Input
            id="published_at"
            name="published_at"
            type="datetime-local"
            disabled={isSubmitting}
            value={publishedAt}
            onChange={(e) => setPublishedAt(e.target.value)}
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

        <button
          className="group/btn relative block h-10 w-full rounded-md bg-accent font-medium text-white duration-150 hover:opacity-75 selection:opacity-75 active:opacity-75 shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Creating..." : "Create event →"}
        </button>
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
}) => {
  return (
    <div className={cn("flex w-full flex-col space-y-2", className)}>
      {children}
    </div>
  );
};



