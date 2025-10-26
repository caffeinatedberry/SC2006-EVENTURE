from datetime import timedelta
from django.utils import timezone
from django.db.models import Prefetch
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.filters import SearchFilter
from rest_framework import permissions, viewsets
from rest_framework.pagination import PageNumberPagination
from .models import Tag, Venue, Event, EventMedia, SavedEvent, DismissedEvent
from .serializers import TagSerializer, VenueSerializer, EventSerializer, EventMediaSerializer, SavedEventSerializer, DismissedEventSerializer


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
    """
    queryset = Event.objects.all().prefetch_related(
        Prefetch("tags", queryset=Tag.objects.all()),
        Prefetch("media", queryset=EventMedia.objects.order_by("sort_order"))
    )
    serializer_class = EventSerializer
    filter_backends = [SearchFilter]
    search_fields = ['title', 'description']


class SavedEventViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to list, retrieve, update, and delete SavedEvent objects.
    
    Requires authentication.
    """
    queryset = SavedEvent.objects.none()
    serializer_class = SavedEventSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return SavedEvent.objects.filter(user=user)

    @action(detail=False, methods=['get'])
    def events(self, request):
        """
        Return the Event objects for the user's saved events (active only).
        """
        saved_events = SavedEvent.objects.active_for_user(request.user) # type: ignore
        events = saved_events.values_list('event_id', flat=True)
        event_qs = Event.objects.filter(id__in=events).select_related('venue', 'organiser').prefetch_related('tags', 'media')

        # Manual pagination
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(event_qs, request)
        if page is not None:
            event_serializer = EventSerializer(page, many=True)
            return paginator.get_paginated_response(event_serializer.data)
        
        event_serializer = EventSerializer(event_qs, many=True)
        return Response(event_serializer.data)

    @action(detail=False, methods=['get'])
    def all_events(self, request):
        """
        Return ALL Event objects for the user's saved events (including removed ones).
        """
        saved_events = SavedEvent.objects.for_user(request.user) # type: ignore
        events = saved_events.values_list('event_id', flat=True)
        event_qs = Event.objects.filter(id__in=events).select_related('venue', 'organiser').prefetch_related('tags', 'media')

        # Manual pagination
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(event_qs, request)
        if page is not None:
            event_serializer = EventSerializer(page, many=True)
            return paginator.get_paginated_response(event_serializer.data)
        
        event_serializer = EventSerializer(event_qs, many=True)
        return Response(event_serializer.data)


class DismissedEventViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to list, retrieve, update, and delete DismissedEvent objects.
    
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

        # Manual pagination
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(event_qs, request)
        if page is not None:
            event_serializer = EventSerializer(page, many=True)
            return paginator.get_paginated_response(event_serializer.data)
        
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
        qs = Event.objects.all()

        user = getattr(self.request, "user", None)
        if user and user.is_authenticated:
            # exclude events the user has actively saved (and not removed)
            qs = qs.exclude(saved_by__user=user, saved_by__is_removed=False)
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
