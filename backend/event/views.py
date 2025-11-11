import random
from django.db import transaction
from rest_framework import status
from django.utils import timezone
from django.db.models import Prefetch
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from rest_framework.filters import SearchFilter
from rest_framework import permissions, viewsets
from datetime import time, datetime, timedelta, timezone as tz
from notifications.models import Notification, NotificationType
from .models import Tag, Venue, Event, EventMedia, SavedEvent, DismissedEvent, EventStatus
from .serializers import TagSerializer, VenueSerializer, EventSerializer, EventMediaSerializer, SavedEventSerializer, SavedEventDetailSerializer, DismissedEventSerializer


DATE_FORMAT = "%Y-%m-%d %H:%M:%S"


def parse_sg_datetime(dt_str: str):
    """
    Parses datetime string in local timezone into UTC datetime object
    """
    try:
        naive_dt = datetime.strptime(dt_str, DATE_FORMAT)
        sg_tz = timezone.get_fixed_timezone(timedelta(hours=8))
        aware_datetime = timezone.make_aware(naive_dt, sg_tz)
        utc_datetime = aware_datetime.astimezone(tz.utc)
        return utc_datetime
    except ValueError as e:
        print(f"Error converting string to datetime: {e}")
    return timezone.now()


def get_datetime_midnight(dt: datetime):
    """
    Get midnight of the datetime object
    """
    date = dt.date()
    sg_tz = timezone.get_fixed_timezone(timedelta(hours=8))
    midnight = timezone.make_aware(datetime.combine(date, time.min), sg_tz)
    utc_midnight = midnight.astimezone(tz.utc)
    return utc_midnight


def _this_weekend_range():
    """
    This utility function returns (sat_date, sun_date) for the current week in server timezone
    """
    today = timezone.localdate()
    weekday = today.isoweekday()    # ISO weekday: Mon=1, ..., Sat=6, Sun=7
    days_until_sat = (6 - weekday) if weekday <= 6 else (6 + (7 - weekday))
    saturday = today + timedelta(days=days_until_sat)
    sunday = saturday + timedelta(days=1)
    return saturday, sunday


# Create your views here.
class TagViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to list, retrieve, update, and delete Tag objects.
    
    Requires authentication.
    """
    queryset = Tag.objects.all()
    serializer_class = TagSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [SearchFilter]
    search_fields = ['slug', 'display_name']


class VenueViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to list, retrieve, update, and delete Venue objects.
    
    Requires authentication.
    """
    queryset = Venue.objects.all()
    serializer_class = VenueSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [SearchFilter]
    search_fields = ['name', 'address']


class EventMediaViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to list, retrieve, update, and delete EventMedia objects.
    
    Requires authentication.
    """
    queryset = EventMedia.objects.all()
    serializer_class = EventMediaSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [SearchFilter]
    search_fields = ['url']


class EventViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to list, retrieve, update, and delete Event objects.

    Requires authentication.
    """
    queryset = Event.objects.all().prefetch_related(
        Prefetch("tags", queryset=Tag.objects.all()),
        Prefetch("media", queryset=EventMedia.objects.order_by("sort_order"))
    )
    serializer_class = EventSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [SearchFilter]
    search_fields = ['title', 'tags__slug', 'tags__display_name']

    def get_queryset(self):
        qs = super().get_queryset()

        # only exclude draft/pending/rejected when search is used
        search = self.request.query_params.get("search")
        if search and search.strip():
            qs = qs.exclude(
                status__in=(
                    EventStatus.DRAFT,
                    EventStatus.PENDING,
                    EventStatus.REJECTED,
                )
            )
        return qs

class SavedEventViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to list, retrieve, update, and delete the User's SavedEvent objects.
    
    Requires authentication.
    """
    queryset = SavedEvent.objects.none()
    serializer_class = SavedEventSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        user = self.request.user
        return SavedEvent.objects.filter(user=user)
    
    def create(self, request, *args, **kwargs):
        """
        Create a saved-event for the requesting user. If a SavedEvent already exists
        for (user, event) and is soft-removed, restore it. If it already exists and
        active, return that existing resource (idempotent).
        """
        user = request.user
        event_id = request.data.get("event")

        if not event_id:
            return Response({"detail": "Missing 'event' field."}, status=status.HTTP_400_BAD_REQUEST)

        # validate target event
        try:
            event = Event.objects.get(pk=event_id)
        except Event.DoesNotExist:
            return Response({"detail": "Event not found."}, status=status.HTTP_404_NOT_FOUND)

        # transaction & select_for_update to avoid race conditions on concurrent saves
        with transaction.atomic():
            existing_qs = SavedEvent.objects.select_for_update().filter(user=user, event=event)

            if existing_qs.exists():
                saved = existing_qs.first()
                # If soft-removed, restore it
                if saved.is_removed:    # type: ignore
                    saved.restore()     # type: ignore
                    serializer = self.get_serializer(saved)
                    return Response(serializer.data, status=status.HTTP_200_OK)
                # Already exists and active
                serializer = self.get_serializer(saved)
                return Response(serializer.data, status=status.HTTP_200_OK)

            # create a new saved event
            saved = SavedEvent.objects.create(user=user, event=event)
            serializer = self.get_serializer(saved)
            headers = self.get_success_headers(serializer.data)
            return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
    
    @action(detail=True, methods=["post"], url_path="set_reminder", url_name="set_reminder")
    def set_reminder(self, request, pk=None):
        """
        Sets list of reminders for the SavedEvent. Returns updated SavedEvent data.
        """
        saved_event = get_object_or_404(SavedEvent, pk=pk)
        if saved_event.user_id != request.user.id:  # type: ignore
            return Response({"detail": "Unauthorised action."}, status=status.HTTP_403_FORBIDDEN)
        
        datetime = request.data.get('datetime')
        if not datetime:
            return Response({"detail": "Missing 'datetime' field."},status=status.HTTP_400_BAD_REQUEST)
        
        # parse datetime string into utc datetime and get deliver_at
        utc_datetime = parse_sg_datetime(datetime)
        deliver_datetime = get_datetime_midnight(utc_datetime)
        
        reminder_at = saved_event.reminder_at
        reminder_list = []
        if reminder_at and len(reminder_at) != 0:
            reminder_list = reminder_at.split(",")
        
        if datetime in reminder_list:
            reminder_list.remove(datetime)
            # remove notification only if not yet delivered
            if deliver_datetime > timezone.now():
                Notification.objects.filter(
                    account=saved_event.user,
                    event=saved_event.event,
                    type=NotificationType.REMINDER,
                    deliver_at=deliver_datetime
                ).delete()
            else:
                return Response({"detail": "Notification already delivered."},status=status.HTTP_400_BAD_REQUEST)
        else:
            reminder_list.append(datetime)
            # helper function for random reminder messages
            def random_message(ev_title: str, ev_time: str):
                ev_time = ":".join(ev_time.split(":")[0:-1])
                is_all_day = ev_time == "00:00"
                templates = [
                    lambda: f"🎉 {ev_title} is happening TODAY {'(All day)!' if is_all_day else f'@ {ev_time}!'}",
                    lambda: f"🔔 Heads up: {ev_title} takes place TODAY{'' if is_all_day else f' @ {ev_time}'}!",
                    lambda: f"📅 Don’t forget: {ev_title} is TODAY{'' if is_all_day else f' @ {ev_time}'}. See you there!",
                    lambda: f"✨ TODAY's the day for {ev_title}{'' if is_all_day else f' @ {ev_time}'} — have fun!",
                    lambda: f"🚀 {ev_title} kicks off TODAY{'' if is_all_day else f' @ {ev_time}'} — ready?"
                ]
                return random.choice(templates)()

            # create notification
            Notification.objects.create_for_user(
                saved_event.user,
                type=NotificationType.REMINDER,
                message=random_message(saved_event.event.title, datetime.split(" ")[1]),
                event=saved_event.event,
                deliver_at=deliver_datetime
            )
        
        reminder_at = ",".join(sorted(reminder_list))
        saved_event.set_reminder(reminder_at)
        serializer = self.get_serializer(saved_event)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    @action(detail=True, methods=["post"], url_path="remove", url_name="remove")
    def remove(self, request, pk=None):
        """
        Soft-remove (is_removed=True) the SavedEvent. Returns updated SavedEvent data.
        """
        saved_event = get_object_or_404(SavedEvent, pk=pk)
        if saved_event.user_id != request.user.id:  # type: ignore
            return Response({"detail": "Unauthorised action."}, status=status.HTTP_403_FORBIDDEN)

        saved_event.remove(soft=True)
        serializer = self.get_serializer(saved_event)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="restore", url_name="restore")
    def restore(self, request, pk=None):
        """
        Restore (is_removed=False) the SavedEvent. Returns updated SavedEvent data.
        """
        saved_event = get_object_or_404(SavedEvent, pk=pk)
        if saved_event.user_id != request.user.id:   # type: ignore
            return Response({"detail": "Unauthorised action."}, status=status.HTTP_403_FORBIDDEN)

        saved_event.restore()
        serializer = self.get_serializer(saved_event)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'])
    def events(self, request):
        """
        Return the Event objects for the user's saved events (active only).
        """
        saved_events = SavedEvent.objects.active_for_user(request.user) # type: ignore
        saved_events_ids = saved_events.values_list(('id'), flat=True)
        saved_events_reminder_ats = saved_events.values_list(('reminder_at'), flat=True)
        events = saved_events.values_list('event_id', flat=True)

        # Map Event ID to the User's Saved Event ID
        saved_map = {}
        for i in range(len(saved_events_ids)):
            saved_map[events[i]] = {
                "id": saved_events_ids[i],
                "reminder_at": saved_events_reminder_ats[i]
            }

        event_qs = Event.objects.filter(id__in=events).select_related('venue', 'organiser').prefetch_related('tags', 'media')
        
        event_serializer = SavedEventDetailSerializer(event_qs, many=True, context={'saved_event_map': saved_map})
        return Response(event_serializer.data)

    @action(detail=False, methods=['get'])
    def all_events(self, request):
        """
        Return ALL Event objects for the user's saved events (including removed ones).
        """
        saved_events = SavedEvent.objects.for_user(request.user) # type: ignore
        events = saved_events.values_list('event_id', flat=True)
        event_qs = Event.objects.filter(id__in=events).select_related('venue', 'organiser').prefetch_related('tags', 'media')
        
        event_serializer = EventSerializer(event_qs, many=True)
        return Response(event_serializer.data)


class DismissedEventViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to list, retrieve, update, and delete the User's DismissedEvent objects.
    
    Requires authentication.
    """
    queryset = DismissedEvent.objects.none()
    serializer_class = DismissedEventSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return DismissedEvent.objects.filter(user=user)

    @action(detail=False, methods=['get'])
    def events(self, request):
        """
        Return the Event objects for the user's dismissed events.
        """
        saved_events = DismissedEvent.objects.for_user(request.user) # type: ignore
        events = saved_events.values_list('event_id', flat=True)
        event_qs = Event.objects.filter(id__in=events).select_related('venue', 'organiser').prefetch_related('tags', 'media')
        
        event_serializer = EventSerializer(event_qs, many=True)
        return Response(event_serializer.data)


class EventFeedViewSet(viewsets.ReadOnlyModelViewSet):
    """
    This read-only endpoint provides the action to list Event objects for the client's Event Feed. The Event Feed will be personalised if the user is authenticated: excludes Events from the Event Feed that the User has actively saved (and not removed), and Events that the User has dismissed. 
    
    Additionally, this endpoint supports the following query parameters:
    - `this_weekend=true`: Filters the event feed to show only events occurring over the coming weekend.

    Does not require authentication.
    """
    queryset = Event.objects.all().prefetch_related(
        Prefetch("tags", queryset=Tag.objects.all()),
        Prefetch("media", queryset=EventMedia.objects.order_by("sort_order"))
    )
    serializer_class = EventSerializer
    filter_backends = [SearchFilter]
    search_fields = ['title', 'description']


    def get_queryset(self):
        qs = super().get_queryset()
        qs = qs.exclude(
            status__in=[
                EventStatus.DRAFT,
                EventStatus.PENDING,
                EventStatus.REJECTED,
            ]
        )

        user = getattr(self.request, "user", None)
        if user and user.is_authenticated:
            # exclude events the user has actively saved (and not removed)
            qs = qs.exclude(id__in=SavedEvent.objects.filter(
                user=user, is_removed=False).values_list("event_id", flat=True))
            # exclude events the user has dismissed
            qs = qs.exclude(dismissed_by__user=user)

        # query param: ?this_weekend=true
        if self.request.query_params.get("this_weekend"): # type: ignore
            start, end = _this_weekend_range()
            # convert queryset to list and filter by event.date_list()
            events = [e for e in qs if any(start <= d <= end for d in e.date_list())]
            # return a queryset filtered by the event ids
            ids = [e.pk for e in events]
            return qs.filter(pk__in=ids)

        return qs
