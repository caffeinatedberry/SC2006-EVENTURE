from django.db.models import Prefetch
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.filters import SearchFilter
from rest_framework import permissions, viewsets
from rest_framework.pagination import PageNumberPagination
from .models import Tag, Venue, Event, EventMedia, SavedEvent, DismissedEvent
from .serializers import TagSerializer, VenueSerializer, EventSerializer, EventMediaSerializer, SavedEventSerializer, DismissedEventSerializer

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
