type NotificationType =
  | "REMINDER"
  | "EVENT_UPDATED"
  | "EVENT_CANCELLED"
  | "EVENT_POSTPONED"
  | "SYSTEM";

type Notif = {
  id: number;
  type: NotificationType;
  account: number;
  event: number | null;
  message: string;
  link_url: string | null;
  created_at: string;
  deliver_at: string;
  read: boolean;
  justRead?: boolean;
};

type NotificationsPage = {
  results: Notif[];
  next?: string | null;
  previous?: string | null;
  count?: number;
};
