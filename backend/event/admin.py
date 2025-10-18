from django.contrib import admin
from .models import Tag, Venue, Event, EventMedia


# Register your models here.
@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ['slug', 'display_name']
    search_fields = ['slug', 'display_name']


@admin.register(Venue)
class VenueAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'address', 'type']
    list_filter = ['type']
    search_fields = ['name', 'address']


@admin.register(EventMedia)
class EventMediaAdmin(admin.ModelAdmin):
    list_display = ['id', 'url', 'alt_text', 'sort_order']
    list_filter = ['url']


class EventMediaInline(admin.TabularInline):
    model = EventMedia
    extra = 1


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    inlines = [EventMediaInline]
    list_display = ['id', 'title', 'venue', 'price_type', 'status', 'ticket_url']
    list_filter = ['tags', 'venue', 'price_type', 'status']
    search_fields = ['title', 'description']
