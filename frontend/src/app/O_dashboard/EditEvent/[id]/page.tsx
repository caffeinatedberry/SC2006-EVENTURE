"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { fetchData } from "@/lib/api";
import { Loader } from "@/components/ui/Loader";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";

type EventApi = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string | null;
  dates: string;
  price_type: "F" | "P";
  ticket_url: string | null;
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
  media?: { url: string; alt_text: string; sort_order: number }[];
};

type VenueType = "ONLINE" | "INDOOR" | "OUTDOOR" | "HYBRID";

const VENUE_TYPES: VenueType[] = ["ONLINE", "INDOOR", "OUTDOOR", "HYBRID"];
const VENUE_TYPE_TAGS = new Set(["online", "indoor", "outdoor", "hybrid"]);
const PRICE_TYPES = [
  { value: "F" as const, label: "Free" },
  { value: "P" as const, label: "Paid" },
];

/* ---------- Helpers ---------- */
async function apiGET<T>(path: string, token?: string): Promise<T> {
  const res = await fetchData<T>(path, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    const msg =
      (typeof res.error === "object" ? JSON.stringify(res.error) : res.error) ||
      `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return res.data as T;
}

async function apiPATCH<T>(path: string, body: any, token?: string): Promise<T> {
  const res = await fetchData<T>(path, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body,
  });
  if (!res.ok) {
    const msg =
      (typeof res.error === "object" ? JSON.stringify(res.error) : res.error) ||
      `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return res.data as T;
}

function Row({
  label,
  htmlFor,
  children,
  help,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  help?: string;
}) {
  return (
    <div className="mb-4">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {help && <p className="text-xs opacity-60 mt-1">{help}</p>}
    </div>
  );
}

/* ---------- Component ---------- */
export default function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();

  const accessToken: string | undefined =
    (session as any)?.accessToken || (session as any)?.user?.accessToken;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [submittingApproval, setSubmittingApproval] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Editable fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tagsCsv, setTagsCsv] = useState("");
  const [ticketUrl, setTicketUrl] = useState("");
  const [venueType, setVenueType] = useState<VenueType>("ONLINE");
  const [venueName, setVenueName] = useState("");
  const [datesCsv, setDatesCsv] = useState("");
  const [priceType, setPriceType] = useState<"F" | "P">("F");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaAlt, setMediaAlt] = useState("");
  const [currentStatus, setCurrentStatus] =
    useState<EventApi["status"]>("DRAFT");

  // Load event
  useEffect(() => {
    if (!id || authStatus === "loading") return;

    (async () => {
      try {
        setLoading(true);
        const ev = await apiGET<EventApi>(`/events/${id}/`, accessToken);
        setTitle(ev.title ?? "");
        setDescription(ev.description ?? "");
        setTicketUrl(ev.ticket_url ?? "");
        setDatesCsv(ev.dates ?? "");
        setPriceType(ev.price_type ?? "F");
        setCurrentStatus(ev.status ?? "DRAFT");

        setTagsCsv((ev.tags ?? []).join(", "));

        // If API doesn't expose venue type, infer from presence of venue
        if (ev.venue) {
          setVenueType("INDOOR"); // default non-online
          setVenueName(ev.venue);
        } else {
          setVenueType("ONLINE");
          setVenueName("");
        }

        const cover = ev.media?.[0];
        setMediaUrl(cover?.url ?? "");
        setMediaAlt(cover?.alt_text ?? "");

        setError(null);
      } catch (e: any) {
        setError(String(e?.message || "Failed to load event"));
      } finally {
        setLoading(false);
      }
    })();
  }, [id, authStatus, accessToken]);

  // Clean dates CSV
  const cleanedDatesCsv = useMemo(
    () =>
      (datesCsv || "")
        .split(",")
        .map((d) => d.trim())
        .filter(Boolean)
        .join(","),
    [datesCsv]
  );

  // Slugify helper
  function slugify(s: string) {
    return s
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");
  }

  // Build tag_slugs; ensure current venue type tag is present, and other venue-type tags are removed
  const tag_slugs = useMemo(() => {
    const fromUser = (tagsCsv || "")
      .split(",")
      .map((t) => slugify(t))
      .filter(Boolean);

    const filtered = fromUser.filter((t) => !VENUE_TYPE_TAGS.has(t));
    const out = new Set<string>(filtered);
    out.add(slugify(venueType));
    return Array.from(out);
  }, [tagsCsv, venueType]);

  const isOnline = venueType === "ONLINE";

  //Build Payload and Validatee
  function buildPayloadAndValidate(opts?: { forcePending?: boolean }) {
    const errs: string[] = [];
    if (!title.trim()) errs.push("Title is required.");
    if (!cleanedDatesCsv) errs.push("At least one date is required.");
    if (!isOnline && !venueName.trim())
      errs.push("Venue name is required for non-online events.");

    if (errs.length) return { error: errs.join("\n") as string, payload: null as any };

    const payload: any = {
      title: title.trim(),
      description,
      ticket_url: ticketUrl || null,
      price_type: priceType,
      dates: cleanedDatesCsv,
      tag_slugs,
      venue_name: isOnline ? null : venueName.trim(),
      venue_type: venueType, 
    };

    if (mediaUrl.trim()) {
      payload.media = [
        {
          url: mediaUrl.trim(),
          alt_text: mediaAlt.trim(),
          sort_order: 0,
        },
      ];
    }

    if (opts?.forcePending) {
      payload.status = "PENDING";
    } else if (currentStatus !== "DRAFT") {
      payload.status = "PENDING"; //If its draft and submitted, change status to pending
    }

    return { error: null as any, payload };
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;

    const { error: vErr, payload } = buildPayloadAndValidate();
    if (vErr) {
      setError(vErr);
      setSuccess(null);
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      await apiPATCH<EventApi>(`/events/${id}/`, payload, accessToken);

      const keptDraft = currentStatus === "DRAFT";
      setSuccess(
        keptDraft ? "✅ Updated! Status kept as DRAFT." : "✅ Updated! Status set to PENDING."
      );

      setTimeout(() => router.push("/O_dashboard/MyRequests"), 800);
    } catch (e: any) {
      setError(String(e?.message || "Save failed"));
    } finally {
      setSaving(false);
    }
  }


  async function onSubmitForApproval() {
    if (!id) return;

    const { error: vErr, payload } = buildPayloadAndValidate({ forcePending: true });
    if (vErr) {
      setError(vErr);
      setSuccess(null);
      return;
    }

    try {
      setSubmittingApproval(true);
      setError(null);
      setSuccess(null);

      await apiPATCH(`/events/${id}/`, payload, accessToken);

      setCurrentStatus("PENDING");
      setSuccess("✅ Submitted for approval. Status set to PENDING.");
      setTimeout(() => router.push("/O_dashboard/MyRequests"), 800);
    } catch (e: any) {
      setError(String(e?.message || "Submit for approval failed"));
    } finally {
      setSubmittingApproval(false);
    }
  }

  async function onCancel() {
    if (!id) return;
    try {
      setCancelling(true);
      setError(null);
      setSuccess(null);

      await apiPATCH(`/events/${id}/`, { status: "CANCELLED" }, accessToken);

      setSuccess("✅ Event cancelled.");
      setTimeout(() => router.push("/O_dashboard/MyRequests"), 600);
    } catch (e: any) {
      setError(String(e?.message || "Cancel failed"));
    } finally {
      setCancelling(false);
      setShowConfirm(false);
    }
  }

  if (authStatus === "loading" || loading) {
    return (
      <div className="h-[60vh] grid place-items-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="px-4 pb-10 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">Edit Event</h1>
      <Link
          href="/O_dashboard/MyRequests"
          className="px-3 py-1.5 rounded border hover:bg-neutral-50 dark:hover:bg-neutral-800"
        >
          ← Back
        </Link>
      </div>

      {error && (
        <p className="mb-4 text-sm text-destructive whitespace-pre-wrap">
          {error}
        </p>
      )}
      {success && (
        <p className="mb-4 text-sm text-green-600 whitespace-pre-wrap">
          {success}
        </p>
      )}

      <form onSubmit={onSave} className="space-y-2">
        <Row label="Title" htmlFor="title">
          <Input
            id="title"
            value={title}
            disabled={saving || submittingApproval}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Row>

        <Row label="Description" htmlFor="description">
          <textarea
            id="description"
            className="w-full rounded-md border px-3 py-2 min-h-[140px]"
            value={description}
            disabled={saving || submittingApproval}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Row>

        <Row
          label="Tags (comma-separated)"
          htmlFor="tagsCsv"
          help='Venue-type tags are auto-managed. If you type "online/indoor/outdoor/hybrid", it will be replaced by your current venue type on save.'
        >
          <Input
            id="tagsCsv"
            value={tagsCsv}
            disabled={saving || submittingApproval}
            onChange={(e) => setTagsCsv(e.target.value)}
            placeholder="music, family, festival"
          />
        </Row>

        <div className="grid sm:grid-cols-2 gap-4">
          <Row label="Venue Type" htmlFor="venueType">
            <select
              id="venueType"
              className="w-full rounded-md border px-3 py-2"
              disabled={saving || submittingApproval}
              value={venueType}
              onChange={(e) => setVenueType(e.target.value as VenueType)}
            >
              {VENUE_TYPES.map((vt) => (
                <option key={vt} value={vt}>
                  {vt}
                </option>
              ))}
            </select>
          </Row>

          <Row
            label="Venue Name"
            htmlFor="venueName"
            help={
              venueType === "ONLINE"
                ? "Disabled for online events."
                : "Required for in-person events."
            }
          >
            <Input
              id="venueName"
              placeholder={
                venueType === "ONLINE"
                  ? "Disabled for online events"
                  : "e.g. Jurong Point"
              }
              disabled={saving || submittingApproval || venueType === "ONLINE"}
              value={venueName}
              onChange={(e) => setVenueName(e.target.value)}
            />
          </Row>
        </div>

        <Row label="Dates (comma-separated, YYYY-MM-DD)" htmlFor="datesCsv">
          <Input
            id="datesCsv"
            placeholder="2025-12-01, 2025-12-05"
            disabled={saving || submittingApproval}
            value={datesCsv}
            onChange={(e) => setDatesCsv(e.target.value)}
          />
        </Row>

        <div className="grid sm:grid-cols-2 gap-4">
          <Row label="Price Type" htmlFor="priceType">
            <select
              id="priceType"
              className="w-full rounded-md border px-3 py-2"
              disabled={saving || submittingApproval}
              value={priceType}
              onChange={(e) => setPriceType(e.target.value as "F" | "P")}
            >
              {PRICE_TYPES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </Row>

          <Row label="Ticket URL" htmlFor="ticket_url">
            <Input
              id="ticket_url"
              type="url"
              placeholder="https://ticketing.example.com/event/123"
              disabled={saving || submittingApproval}
              value={ticketUrl}
              onChange={(e) => setTicketUrl(e.target.value)}
            />
          </Row>
        </div>

        {/* Media Fields */}
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <Row label="Image URL" htmlFor="mediaUrl">
            <Input
              id="mediaUrl"
              type="url"
              placeholder="https://example.com/image.jpg"
              disabled={saving || submittingApproval}
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
            />
          </Row>
          <Row label="Image Alt Text" htmlFor="mediaAlt">
            <Input
              id="mediaAlt"
              placeholder="Describe the image"
              disabled={saving || submittingApproval}
              value={mediaAlt}
              onChange={(e) => setMediaAlt(e.target.value)}
            />
          </Row>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 items-center">
          <button
            type="submit"
            disabled={saving || submittingApproval}
            className="px-4 py-2 rounded-md bg-accent text-white hover:opacity-85 disabled:opacity-60"
          >
            {saving ? "Updating..." : "Update Event"}
          </button>

          {/* Submit for approval = updates all fields + sets status to PENDING; only when DRAFT */}
          {currentStatus === "DRAFT" && (
            <button
              type="button"
              onClick={onSubmitForApproval}
              disabled={submittingApproval || saving}
              className="px-4 py-2 rounded-md bg-blue-600 text-white hover:opacity-90 disabled:opacity-60"
            >
              {submittingApproval ? "Submitting..." : "Submit for Approval"}
            </button>
          )}

          <Link
            href="/O_dashboard/MyRequests"
            className="px-4 py-2 rounded-md border hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            Back
          </Link>

          {/* Cancel Event (destructive) */}
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            disabled={cancelling}
            className="ml-auto px-4 py-2 rounded-md border border-red-500 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-60"
          >
            {cancelling ? "Cancelling..." : "Cancel Event"}
          </button>
        </div>
      </form>

      {/* Confirm overlay */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-neutral-900 p-5 shadow-xl">
            <h3 className="text-lg font-semibold mb-2">Cancel this event?</h3>
            <p className="text-sm opacity-80 mb-4">
              This will set the event status to <b>CANCELLED</b>.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                className="px-3 py-1.5 rounded border hover:bg-neutral-50 dark:hover:bg-neutral-800"
                onClick={() => setShowConfirm(false)}
                disabled={cancelling}
              >
                Keep Event
              </button>
              <button
                className="px-3 py-1.5 rounded bg-red-600 text-white hover:opacity-90 disabled:opacity-60"
                onClick={onCancel}
                disabled={cancelling}
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}



