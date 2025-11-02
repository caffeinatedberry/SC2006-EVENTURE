from rest_framework import serializers
from .models import Tag, Venue, Event, EventMedia, SavedEvent, DismissedEvent


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['slug', 'display_name']

class VenueSerializer(serializers.ModelSerializer):
    class Meta:
        model = Venue
        fields = ['id', 'name', 'address', 'lat', 'lng', 'type']

class EventMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventMedia
        fields = ['id', 'url', 'alt_text', 'sort_order']

class EventSerializer(serializers.ModelSerializer):
    media = EventMediaSerializer(many=True, read_only=True)

    class Meta:
        model = Event
        fields = ['id', 'title', 'description', 'tags', 'media', 'venue',
                  'dates', 'times', 'price_type', 'status', 'ticket_url', 'organiser']

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if 'tags' in data:
            tag_objs = getattr(instance, 'tags', None)
            if tag_objs is not None:
                data['tags'] = [tag.slug for tag in tag_objs.all()]
        if 'organiser' in data:
            organiser_objs = getattr(instance, 'organiser', None)
            organiser_profile_objs = getattr(organiser_objs, 'organiser_profile', None)
            if organiser_profile_objs:
                data['organiser'] = getattr(
                    organiser_profile_objs, 'organisation_name', None)
        return data

class SavedEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedEvent
        fields = '__all__'

class SavedEventDetailSerializer(EventSerializer):
    saved_event_id = serializers.SerializerMethodField()
    saved_event_reminder_at = serializers.SerializerMethodField()

    class Meta(EventSerializer.Meta):
        fields = ['saved_event_id', 'saved_event_reminder_at'] + EventSerializer.Meta.fields

    def get_saved_event_id(self, obj):
        mapping = self.context.get('saved_event_map') or {}
        return mapping.get(obj.id).get("id") # type: ignore
    
    def get_saved_event_reminder_at(self, obj):
        mapping = self.context.get('saved_event_map') or {}
        return mapping.get(obj.id).get("reminder_at") # type: ignore

class DismissedEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = DismissedEvent
        fields = '__all__'
