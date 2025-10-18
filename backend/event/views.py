from .models import Tag, Venue, Event, EventMedia
from django.db.models import Prefetch
from rest_framework import permissions, viewsets
from rest_framework.filters import SearchFilter
from .serializers import TagSerializer, VenueSerializer, EventSerializer, EventMediaSerializer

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
    filter_backends = [SearchFilter]
    search_fields = ['title', 'description']
