import requests
from django.conf import settings
from urllib.parse import urljoin
from django.db import transaction
from django.utils import timezone
from notifications.models import Notification, NotificationType
from django.core.management.base import BaseCommand
from event.models import Event, PriceType, SavedEvent, Venue, EventMedia, Tag, VenueType, EventStatus


IMPORT_SOURCE = "TicketMaster"
TM_API_BASE = settings.TICKETMASTER_API_BASE
TM_API_KEY = settings.TICKETMASTER_API_KEY
TM_VENUE_ID_LIST = [
    "Z2ymWIMJlyZziZ766", "Z2ymWIMJlyZziZ7ke", "Z2ymWIMJlyZziZddk", "Z2ymWIMJlyZziZeAe", "Z7r9jZaeEX", "Z8ymWIMJlyZziZevaF", "ZFr9jZFkFk", "ZCymWIMJlyZziZev", "Z7r9jZaeEm", "Z7r9jZaen5", "ZCymWIMJlyZziZ11", "Z2ymWIMJlyZziZAdk", "Z2ymWIMJlyZziZde7", "ZCymWIMJlyZziZae", "KovZ9177tbV", "Z2ymWIMJlyZziZdva", "KovZ917AYij", "Z7r9jZaejO", "ZFr9jZ1avd", "KovZpZA66lkA", "KovZ917AsP1"
]
TM_STATUS_MAP = {
    "": EventStatus.PENDING,
    "onsale": EventStatus.ONSALE,
    "offsale": EventStatus.OFFSALE,
    "canceled": EventStatus.CANCELLED,
    "postponed": EventStatus.POSTPONED,
    "rescheduled": EventStatus.RESCHEDULED
}


def _int_or_zero(val):
    try:
        return int(val)
    except (TypeError, ValueError):
        return 0


def tm_get(path, params=None):
    if params is None:
        params = {}
    params.update({"apikey": TM_API_KEY, "size": 50})
    url = urljoin(TM_API_BASE, path)
    response = requests.get(url, params=params, timeout=15)
    response.raise_for_status()
    return response.json()


def merge_existing_str(existing_str, new_str):
    """
    Combine existing comma-separated values and new value into a sorted comma-separated string
    """
    existing = set(filter(None, [d.strip()
                   for d in (existing_str or "").split(",")]))
    combined = existing.union(set([new_str]))
    combined = {d for d in combined if d}
    sorted_list = sorted(combined)
    return ",".join(sorted_list)


def _split_csv(s: str):
    if not s:
        return []
    return [p.strip() for p in s.split(",") if p and p.strip()]


class Command(BaseCommand):
    help = "Fetch data from the TicketMaster API and populate the database"

    def add_arguments(self, parser):
        parser.add_argument("--page", type=int, default=0)
        parser.add_argument("--max-pages", type=int, default=1)
        parser.add_argument("--keyword", type=str, default="")
        parser.add_argument("--tags", type=str, default="")
        parser.add_argument("--restrict-venue", type=str, default="false")

    def handle(self, *args, **kwargs):
        params = {}
        page = kwargs["page"]
        max_pages = kwargs["max_pages"]
        keyword = kwargs["keyword"]
        tags = kwargs["tags"]
        restrict_venue = kwargs["restrict_venue"].lower()

        if keyword:
            params["keyword"] = keyword.replace("_", " ")
        if tags:
            params["classificationName"] = tags
        if restrict_venue == "true":
            params["venueId"] = TM_VENUE_ID_LIST

        fetched_pages = 0
        num_events = 0
        num_created_events = 0

        while True:
            self.stdout.write(f"[Fetch_TM] ↻ Fetching events from page {page}")
            # update page number for API result pagination
            params["page"] = page
            data = tm_get("/discovery/v2/events.json", params)
            events = data.get("_embedded", {}).get("events", [])

            if not events:
                self.stdout.write("[Fetch_TM] ✓ No events on page, finishing.")
                break

            prev_ev_title = ""
            status_changed = False
            for ev in events:
                try:
                    created, event_obj, status_changed = self._process_event(
                        ev, prev_ev_title)
                    prev_ev_title = event_obj.title
                    if created:
                        num_created_events += 1
                    num_events += 1
                except Exception as e:
                    self.stderr.write(
                        f"[Fetch_TM] ⚠ Failed to import event {ev.get('id')}: {e}")

                if status_changed:
                    try:
                        for se in SavedEvent.objects.filter(event=event_obj, is_removed=False)\
                        .select_related("user"):
                            if event_obj:
                                ntype = NotificationType.EVENT_UPDATED
                                if event_obj.status == NotificationType.EVENT_CANCELLED:
                                    ntype = NotificationType.EVENT_CANCELLED
                                elif event_obj.status == NotificationType.EVENT_POSTPONED:
                                    ntype = NotificationType.EVENT_POSTPONED

                                Notification.objects.create_for_user(
                                    se.user,
                                    type=ntype,
                                    message=f"{event_obj.title} has updated its status to {event_obj.status}!",
                                    event=event_obj,
                                    deliver_at=timezone.now()
                                )
                    except Exception as e:
                        self.stderr.write(
                            f"[Fetch_TM] ⚠ Failed to create status changed notifications for event {ev.get('id')}: {e}")

            fetched_pages += 1
            if max_pages and fetched_pages >= max_pages:
                break

            links = data.get("_links", {})
            next_link = links.get("next", {}).get("href")
            if not next_link:
                break
            page += 1

        self.stdout.write(
            f"[Fetch_TM] ✓ Fetching completed! Created {num_created_events} events from {num_events} external events!")

    @transaction.atomic
    def _process_event(self, ev, prev_event_title):
        #############
        #   Venue   #
        #############
        venue_data = (ev.get("_embedded", {}).get("venues") or [None])[0]
        venue = None
        if venue_data:
            venue_defaults = {
                "address": (venue_data.get("address") or {}).get("line1", ""),
                # type: ignore
                "lat": float((venue_data.get("location") or {}).get("latitude")) if venue_data.get("location") else None,
                # type: ignore
                "lng": float((venue_data.get("location") or {}).get("longitude")) if venue_data.get("location") else None,
                "type": VenueType.OUTDOOR if venue_data.get("location") else VenueType.ONLINE,
                "imported": True,
                "import_source": IMPORT_SOURCE,
            }
            venue, _ = Venue.objects.get_or_create(
                name=venue_data.get("name"),
                defaults=venue_defaults
            )

        #############
        #   Event   #
        #############
        # check if event already exists
        event_title = ev.get("name")
        event_obj = Event.objects.filter(title=event_title).first()

        # get event date/time
        start = ev.get("dates", {}).get("start", {}) or {}
        new_date = (start.get("localDate") or "").strip()
        new_time = (start.get("localTime") or "").strip()
        date_time_map = {}

        # if previous events are the same events, get existing date & time
        if event_title == prev_event_title and event_obj:
            existing_dates = _split_csv(event_obj.dates or "")
            existing_times = _split_csv(event_obj.times or "")

            maxlen = max(len(existing_dates), len(existing_times))
            for i in range(maxlen):
                d = existing_dates[i] if i < len(existing_dates) else ""
                t = existing_times[i] if i < len(existing_times) else ""
                if not d:
                    continue
                date_time_map[d] = t

        if new_date:
            date_time_map[new_date] = new_time

        sorted_dates = sorted(date_time_map.keys())
        serialized_dates = ",".join(sorted_dates)
        serialized_times = ",".join(
            [date_time_map[d] if date_time_map[d] else "" for d in sorted_dates])

        # get event status
        status = ev.get("dates", {}).get("status", {})
        status_code = TM_STATUS_MAP[status.get("code", "")]
        # if existing event, check if status has changed
        status_changed = False
        if event_obj:
            existing_status = event_obj.status
            # if status has changed
            if status_code != existing_status:
                status_changed = True

        event_defaults = {
            "description": ev.get("info") or ev.get("description") or "",
            "ticket_url": ev.get("url"),
            "venue": venue,
            "dates": serialized_dates,
            "times": serialized_times,
            "price_type": PriceType.PAID if ev.get("priceRanges") else PriceType.FREE,
            "status": status_code,
            "imported": True,
            "import_source": IMPORT_SOURCE,
            "updated_at": timezone.now(),
        }

        event_obj, created = Event.objects.update_or_create(
            title=ev.get("name"),
            defaults=event_defaults
        )

        #############################
        #   Tags/classifications    #
        #############################
        for clsf in ev.get("classifications", []):
            if clsf.get("segment"):
                seg = clsf["segment"].get("name")
                if seg:
                    tag_obj, _ = Tag.objects.get_or_create(
                        slug=seg.lower().replace(" ", "-"),
                        defaults={
                            "display_name": seg,
                            "imported": True,
                            "import_source": IMPORT_SOURCE,
                        }
                    )
                    event_obj.tags.add(tag_obj)
            for field in ("genre", "subGenre"):
                if clsf.get(field) and clsf[field].get("name"):
                    name = clsf[field]["name"]
                    tag_obj, _ = Tag.objects.get_or_create(
                        slug=name.lower().replace(" ", "-"),
                        defaults={
                            "display_name": name,
                            "imported": True,
                            "import_source": IMPORT_SOURCE,
                        }
                    )
                    event_obj.tags.add(tag_obj)

        ###################
        #   Event Media   #
        ###################
        EventMedia.objects.filter(event=event_obj).delete()
        event_images = ev.get("images", []) or []

        # Sort by (height desc, width desc)
        sorted_images = sorted(
            event_images,
            key=lambda img: (_int_or_zero(img.get("height")),
                             _int_or_zero(img.get("width"))),
            reverse=True
        )

        for idx, img in enumerate(sorted_images):
            EventMedia.objects.create(
                event=event_obj,
                url=img.get("url"),
                alt_text=img.get("ratio") or "",
                sort_order=idx,
                imported=True,
                import_source=IMPORT_SOURCE,
            )

        self.stdout.write(f"             Imported event: {event_obj}")
        return created, event_obj, status_changed
