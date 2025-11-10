from rest_framework import status
from rest_framework.response import Response
from rest_framework.filters import SearchFilter
from django.core.management import call_command
from rest_framework import permissions, viewsets
from event.models import Event
from event.serializers import EventSerializer
from .serializers import FetchEventsSerializer


class FetchEventsViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to fetch Event data from the TicketMaster API.

    Requires authentication.
    """
    queryset = Event.objects.all()
    serializer_class = FetchEventsSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [SearchFilter]
    search_fields = ['title', 'description']

    def list(self, request):
        serializer = FetchEventsSerializer(many=True)
        return Response(serializer.data)

    def create(self, request):
        try:
            latest_event = Event.objects.first()
            try:
                data = request.data

                page = data.get("page")
                if page is None or page == '':
                    page = 0

                max_pages = data.get("max_pages")
                if max_pages is None or max_pages == '':
                    max_pages = 1

                keyword = data.get("keyword")
                tags = data.get("tags")
                restrict_venue = data.get("restrict_venue")

                call_command(
                    'fetch_tm', f'--page={page}', f'--max-pages={max_pages}', 
                    f'--keyword={keyword}', f'--tags={tags}', 
                    f'--restrict-venue={restrict_venue}')
            except Exception as e:
                pass

            new_latest_event = Event.objects.first()
            if latest_event and new_latest_event:
                start_pk = latest_event.pk + 1
                end_pk = new_latest_event.pk
                created_events = Event.objects.filter(pk__range=(start_pk, end_pk))
                if (created_events):
                    serializer = EventSerializer(created_events, many=True)
                    return Response(serializer.data, status=status.HTTP_200_OK)
                return Response({"detail": f"Successfully executed `fetch_tm` command. No events created."}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"detail": f"Error executing management command: {e}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
