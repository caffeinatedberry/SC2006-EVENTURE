import { Dispatch, SetStateAction, ReactNode } from "react";

export type Event = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string;
  dates: string[];
  times: string[];
  media: string[];
  price_type: string;
  ticket_url: string | null;
  organiser: string | null;
  organiser_name: string | null;
  status: string;
};

export type EventDetailsProps = {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  onTriggerSave?: () => void;
  children?: ReactNode;
  event: {
    id?: number;
    title?: string;
    description?: string;
    tags?: string[];
    venue?: string;
    dates?: string[];
    times?: string[];
    price_type?: string;
    ticket_url?: string | null;
    organiser?: string | null;
    organiser_name?: string | null;
  };
  className?: string;
};

export type EventApiResponse = {
  id: number;
  title: string;
  description: string;
  tags: string[];
  venue: string;
  dates: string; // comma-separated string from backend
  times: string; // comma-separated string from backend
  media: { id: number; url: string; alt_text: string }[];
  price_type: string;
  ticket_url: string | null;
  organiser: string | null;
  organiser_name: string | null;
  status: string;
};

export type EventFeedPage = {
  events: Event[];
  nextPage?: number;
  raw: any;
};

export type SavedEvent = Event & {
  saved_event_id: number;
  reminder_at: string | null;
  is_removed: boolean;
};

export type SavedEventDetailsApiResponse = EventApiResponse & {
  saved_event_id: number;
  saved_event_reminder_at: string | null;
};

export type SavedEventOccurrence = SavedEvent & {
  occurrenceDate: string;
  occurrenceTime: string;
  originalDates: string[];
};
