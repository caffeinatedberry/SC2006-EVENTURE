from rest_framework import serializers
from event.models import Event


class FetchEventsSerializer(serializers.ModelSerializer):
    page = serializers.IntegerField(write_only=True)
    max_pages = serializers.IntegerField(write_only=True)
    keyword = serializers.CharField(max_length=250, write_only=True)
    tags = serializers.CharField(max_length=250, write_only=True)
    restrict_venue = serializers.BooleanField(write_only=True)

    class Meta:
        model = Event
        fields = ['page', 'max_pages', 'keyword', 'tags', 'restrict_venue']
