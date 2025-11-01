from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Notification
from .serializers import NotificationSerializer


# Create your views here.
class NotificationViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to list, retrieve, update, and delete the user's Notification objects.
    
    Requires authentication.
    """
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.for_user(self.request.user)
    
    @action(detail=True, methods=["post"])
    def mark_read(self, request, pk=None):
        """
        Marks the Notification as read (read=True). Returns updated Notification data.
        """
        obj = self.get_object()
        obj.mark_as_read()
        serializer = self.get_serializer(obj)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=False, methods=["post"])
    def mark_all_read(self, request):
        """
        Marks all the user's Notifications as read (read=True). Returns the count of updated Notifications.
        """
        qs = self.get_queryset().filter(read=False)
        updated = qs.update(read=True)
        return Response({"updated": updated}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=["get"])
    def unread_count(self, request):
        """
        Returns the user's unread Notification count.
        """
        return Response({"count": Notification.objects.unread_for_user(request.user).count()})
