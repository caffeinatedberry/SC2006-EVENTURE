"use client";

import { cn } from "@/lib/utils";
import React, { useMemo, useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Label } from "@/components/ui/Label";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { fetchData } from "@/lib/api";

//Types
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

//Contsants
const PRICE_TYPES = [
  { value: "F", label: "Free" },
  { value: "P", label: "Paid" },
] as const;

const VENUE_TYPES = ["ONLINE", "INDOOR", "OUTDOOR", "HYBRID"] as const;
type VenueType = (typeof VENUE_TYPES)[number];

export default function CreateEventPage() {
  const { data: session, status } = useSession();
  const accessToken: string | undefined =
    (session as any)?.accessToken || (session as any)?.user?.accessToken;

  const organiserId =
    (session as any)?.user?.organiser_id ||
    (session as any)?.user?.id ||
    null;

  //Form States
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tagsCsv, setTagsCsv] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueType, setVenueType] = useState<VenueType>("ONLINE");
  const [datesCsv, setDatesCsv] = useState("");
  const [priceType, setPriceType] = useState<"F" | "P">("F");
  const [ticketUrl, setTicketUrl] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaAlt, setMediaAlt] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [nonFieldError, setNonFieldError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Clear venue name when ONLINE
  useEffect(() => {
    if (venueType === "ONLINE") setVenueName("");
  }, [venueType]);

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

  const finalTagSlugs = useMemo(() => {
    const vt = venueType.toLowerCase();
    const set = new Set<string>(tagSlugsArray.map((t) => t.toLowerCase()));
    set.add(vt);
    return Array.from(set);
  }, [tagSlugsArray, venueType]);


  async function submitEvent(statusValue: "DRAFT" | "PENDING") {
    setIsSubmitting(true);
    setErrors({});
    setNonFieldError(null);
    setSuccessMsg(null);

    try {
      const fErrs: Record<string, string[]> = {};

      // Required field checks
      if (!title.trim()) fErrs.title = ["Title is required."];
      if (!description.trim()) fErrs.description = ["Description is required."];
      if (!tagsCsv.trim()) fErrs.tagsCsv = ["At least one tag is required."];
      if (!cleanedDatesCsv) fErrs.dates = ["At least one date is required."];
      if (!priceType) fErrs.price_type = ["Price type is required."];
      if (!ticketUrl.trim()) fErrs.ticket_url = ["Ticket URL is required."];
      if (!mediaUrl.trim()) fErrs.mediaUrl = ["Media URL is required."];

      const isOnline = venueType === "ONLINE";
      if (!venueType) fErrs.venueType = ["Venue type is required."];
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
        description: description.trim(),
        tag_slugs: finalTagSlugs,
        venue_name: isOnline ? null : venueName.trim(),
        venue_type: venueType,
        dates: cleanedDatesCsv,
        price_type: priceType,
        status: statusValue,
        ticket_url: ticketUrl.trim(),
        organiser: organiserId,
        published_at: null,
        media: [
          {
            url: mediaUrl.trim(),
            alt_text: mediaAlt.trim(),
            sort_order: 0,
          },
        ],
      };

      await apiPOST<CreatedEventResponse>("/events/", payload, accessToken);

      setSuccessMsg(
        `✅ Event ${
          statusValue === "DRAFT" ? "saved as draft" : "submitted"
        } successfully!`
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
      setMediaUrl("");
      setMediaAlt("");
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

  //UI
  return (
    <div className="mx-auto w-full max-w-2xl rounded-none bg-background p-4 md:rounded-2xl md:p-8 lg:dark:bg-black lg:border border-neutral-200 dark:border-white/[0.1]">
      <h2 className="text-3xl font-semibold text-neutral-800 dark:text-neutral-200">
        Create an Event
      </h2>
      <p className="mt-2 max-w-sm text-sm text-neutral-600 dark:text-neutral-300">
        All fields are required to proceed.
      </p>

      <form className="my-8" onSubmit={(e) => e.preventDefault()}>
        {/* Title */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="title">
            Title <span className="text-destructive">*</span>
          </Label>
          {errors.title && <FieldErrors errors={errors.title} />}
          <Input
            id="title"
            type="text"
            placeholder="The Christmas Atelier 2025"
            disabled={isSubmitting}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </LabelInputContainer>

        {/* Description */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="description">
            Description <span className="text-destructive">*</span>
          </Label>
          {errors.description && <FieldErrors errors={errors.description} />}
          <textarea
            id="description"
            placeholder="Describe your event..."
            className="w-full rounded-md border px-3 py-2 min-h-28"
            disabled={isSubmitting}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </LabelInputContainer>

        {/* Tags */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="tagsCsv">
            Tags (comma-separated) <span className="text-destructive">*</span>
          </Label>
          {errors.tagsCsv && <FieldErrors errors={errors.tagsCsv} />}
          <Input
            id="tagsCsv"
            type="text"
            placeholder="concert, entertainment"
            disabled={isSubmitting}
            value={tagsCsv}
            onChange={(e) => setTagsCsv(e.target.value)}
          />
        </LabelInputContainer>

        {/* Venue Type */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="venueType">
            Venue Type <span className="text-destructive">*</span>
          </Label>
          {errors.venueType && <FieldErrors errors={errors.venueType} />}
          <select
            id="venueType"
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

        {/* Venue Name */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="venueName">
            Venue Name{" "}
            {venueType !== "ONLINE" && (
              <span className="text-destructive">*</span>
            )}
          </Label>
          {errors.venue_name && <FieldErrors errors={errors.venue_name} />}
          <Input
            id="venueName"
            type="text"
            placeholder={
              venueType === "ONLINE"
                ? "Disabled for online events"
                : "e.g. National Stadium"
            }
            disabled={isSubmitting || venueType === "ONLINE"}
            value={venueName}
            onChange={(e) => setVenueName(e.target.value)}
          />
        </LabelInputContainer>

        {/* Dates */}
        <LabelInputContainer className="mb-4">
          <Label htmlFor="dates">
            Dates (comma-separated) <span className="text-destructive">*</span>
          </Label>
          {errors.dates && <FieldErrors errors={errors.dates} />}
          <Input
            id="dates"
            type="text"
            placeholder="2025-11-27, 2025-11-28"
            disabled={isSubmitting}
            value={datesCsv}
            onChange={(e) => setDatesCsv(e.target.value)}
          />
        </LabelInputContainer>

        {/* Price + Ticket */}
        <div className="grid sm:grid-cols-2 gap-4">
          <LabelInputContainer>
            <Label htmlFor="price_type">
              Price Type <span className="text-destructive">*</span>
            </Label>
            {errors.price_type && <FieldErrors errors={errors.price_type} />}
            <select
              id="price_type"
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
            <Label htmlFor="ticket_url">
              Ticket URL <span className="text-destructive">*</span>
            </Label>
            {errors.ticket_url && <FieldErrors errors={errors.ticket_url} />}
            <Input
              id="ticket_url"
              type="url"
              placeholder="https://ticketing.example.com/event/123"
              disabled={isSubmitting}
              value={ticketUrl}
              onChange={(e) => setTicketUrl(e.target.value)}
            />
          </LabelInputContainer>
        </div>

        {/* Media */}
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <LabelInputContainer>
            <Label htmlFor="mediaUrl">
              Media URL <span className="text-destructive">*</span>
            </Label>
            {errors.mediaUrl && <FieldErrors errors={errors.mediaUrl} />}
            <Input
              id="mediaUrl"
              type="url"
              placeholder="https://example.com/image.jpg"
              disabled={isSubmitting}
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
            />
          </LabelInputContainer>
          <LabelInputContainer>
            <Label htmlFor="mediaAlt">Alt Text (optional)</Label>
            <Input
              id="mediaAlt"
              placeholder="Describe the image"
              disabled={isSubmitting}
              value={mediaAlt}
              onChange={(e) => setMediaAlt(e.target.value)}
            />
          </LabelInputContainer>
        </div>

        {nonFieldError && (
          <p className="mt-4 text-sm text-destructive whitespace-pre-wrap">
            {nonFieldError}
          </p>
        )}
        {successMsg && (
          <p className="mt-4 text-sm text-green-600 whitespace-pre-wrap">
            {successMsg}
          </p>
        )}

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

//UI Helpers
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
  <div className={cn("flex w-full flex-col space-y-2 relative", className)}>
    {children}
  </div>
);






