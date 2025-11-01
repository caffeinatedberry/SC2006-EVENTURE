from rest_framework import serializers
from django.utils.text import slugify
from django.db import transaction  # NEW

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
    # Make media WRITEABLE so incoming nested data is validated & available in create()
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

    class Meta:
        model = Event
        fields = [
            'id', 'title', 'description',
            'tags', 'media', 'venue',
            'dates', 'price_type', 'status', 'ticket_url', 'organiser',
            'created_at', 'updated_at', 'published_at',
            # write-only helpers:
            'tag_slugs', 'venue_name',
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

    def _upsert_venue(self, name):
        vname = (name or "").strip()
        if not vname:
            return None
        venue, _ = Venue.objects.get_or_create(name=vname[:255])
        return venue

    @transaction.atomic
    def create(self, validated_data):
        media_data = validated_data.pop('media', [])          # <-- take nested media
        tag_slugs = validated_data.pop('tag_slugs', [])
        venue_name = validated_data.pop('venue_name', None)

        event = Event.objects.create(**validated_data)

        if tag_slugs:
            tags = self._upsert_tags(tag_slugs)
            if tags:
                event.tags.set(tags)

        if venue_name is not None:
            venue = self._upsert_venue(venue_name)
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
        media_data = validated_data.pop('media', None)        # None => not provided (no change)
        tag_slugs = validated_data.pop('tag_slugs', None)
        venue_name = validated_data.pop('venue_name', None)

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

        if venue_name is not None:
            venue = self._upsert_venue(venue_name)
            instance.venue = venue  # can be None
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


class SavedEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedEvent
        fields = '__all__'

class DismissedEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = DismissedEvent
        fields = '__all__'
