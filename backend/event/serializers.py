from rest_framework import serializers
from django.utils.text import slugify
from django.db import transaction

from .models import (
    Tag,
    Venue,
    Event,
    EventMedia,
    SavedEvent,
    DismissedEvent,
    VenueType,
)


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
    # Make media WRITEABLE 
    media = EventMediaSerializer(many=True, required=False)

    # READ-ONLY representations for existing relations
    tags = serializers.SlugRelatedField(
        many=True, slug_field='slug', read_only=True
    )
    venue = serializers.SlugRelatedField(
        slug_field='name', queryset=Venue.objects.all(),
        allow_null=True, required=False
    )

    # WRITE-ONLY helpers
    tag_slugs = serializers.ListField(
        child=serializers.CharField(),
        write_only=True,
        required=False,
        help_text="List of tag slugs (or names); will be slugified and created if missing.",
    )
    venue_name = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
        allow_null=True,
        help_text="Venue name; will be created if missing.",
    )
 
    venue_type = serializers.ChoiceField(
        choices=VenueType.choices,
        write_only=True,
        required=False,
        help_text="ONLINE | INDOOR | OUTDOOR | HYBRID",
    )

    class Meta:
        model = Event
        fields = [
            'id', 'title', 'description',
            'tags', 'media', 'venue',
            'dates', 'price_type', 'status', 'ticket_url', 'organiser',
            'created_at', 'updated_at', 'published_at',
            # write-only helpers:
            'tag_slugs', 'venue_name', 'venue_type',
        ]
        read_only_fields = ('created_at', 'updated_at')

    def _upsert_tags(self, slugs_or_names):
        tag_objs = []
        for raw in slugs_or_names:
            text = (raw or "").strip()
            if not text:
                continue
            slug = slugify(text)
            default_display = text or slug.replace('-', ' ').title()
            tag, _ = Tag.objects.get_or_create(
                slug=slug,
                defaults={'display_name': default_display[:150]},
            )
            tag_objs.append(tag)
        return tag_objs

    def _upsert_venue(self, name, vtype=None):
        """
        Create or fetch a Venue by name. If creating, set its type.
        If existing and a different vtype is provided, update the type.
        """
        vname = (name or "").strip()
        if not vname:
            return None

        venue, created = Venue.objects.get_or_create(
            name=vname[:255],
            defaults={'type': vtype or VenueType.ONLINE}
        )
        if not created and vtype and venue.type != vtype:
            venue.type = vtype
            venue.save(update_fields=['type'])
        return venue

    @transaction.atomic
    def create(self, validated_data):
        media_data = validated_data.pop('media', [])
        tag_slugs = validated_data.pop('tag_slugs', [])
        venue_name = validated_data.pop('venue_name', None)
        vtype = validated_data.pop('venue_type', None)

        event = Event.objects.create(**validated_data)

        if tag_slugs:
            tags = self._upsert_tags(tag_slugs)
            if tags:
                event.tags.set(tags)

        if venue_name is not None:
            venue = self._upsert_venue(venue_name, vtype)
            if venue:
                event.venue = venue
                event.save(update_fields=['venue'])

        # Create child media rows (defaults sort_order to 0 if not provided)
        for m in media_data:
            EventMedia.objects.create(
                event=event,
                url=m.get('url', ''),
                alt_text=m.get('alt_text', ''),
                sort_order=m.get('sort_order', 0),
            )

        return event

    @transaction.atomic
    def update(self, instance, validated_data):
        media_data = validated_data.pop('media', None)        # None 
        tag_slugs = validated_data.pop('tag_slugs', None)

        _MISSING = object()
        venue_name = validated_data.pop('venue_name', _MISSING)
        vtype = validated_data.pop('venue_type', None)

        # Update scalar fields
        for field in [
            'title', 'description', 'dates', 'price_type',
            'status', 'ticket_url', 'organiser', 'published_at'
        ]:
            if field in validated_data:
                setattr(instance, field, validated_data[field])
        instance.save()

        if tag_slugs is not None:
            tags = self._upsert_tags(tag_slugs)
            instance.tags.set(tags)

        # If venue_name was provided (even if null), update/clear the venue
        if venue_name is not _MISSING:
            venue = self._upsert_venue(venue_name, vtype)  
            instance.venue = venue
            instance.save(update_fields=['venue'])

        # If media is provided, replace current set with provided list
        if media_data is not None:
            instance.media.all().delete()
            for m in media_data:
                EventMedia.objects.create(
                    event=instance,
                    url=m.get('url', ''),
                    alt_text=m.get('alt_text', ''),
                    sort_order=m.get('sort_order', 0),
                )

        return instance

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
