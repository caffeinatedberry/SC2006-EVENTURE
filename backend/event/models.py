from django.db import models
from accounts.models import Organiser
from django.utils.translation import gettext_lazy as _


# ENUMERATION CLASSES
# PriceType enum
class PriceType(models.TextChoices):
    FREE = "F", "Free"
    PAID = "P", "Paid"

# EventStatus enum
class EventStatus(models.TextChoices):
    DRAFT = "DRAFT", "Draft"
    PENDING = "PENDING", "Pending"
    REJECTED = "REJECTED", "Rejected"
    APPROVED = "APPROVED", "Approved"
    UPCOMING = "UPCOMING", "Upcoming"
    ONGOING = "ONGOING", "Ongoing"
    PAST = "PAST", "Past"
    CANCELLED = "CANCELLED", "Cancelled"
    POSTPONED = "POSTPONED", "Postponed"

# VenueType enum
class VenueType(models.TextChoices):
    ONLINE = "ONLINE", "Online"
    INDOOR = "INDOOR", "Indoor"
    OUTDOOR = "OUTDOOR", "Outdoor"
    HYBRID = "HYBRID", "Hybrid"


# ENTITY CLASSES
# Tag Class
class Tag(models.Model):
    slug = models.CharField(_("slug"), max_length=150, unique=True)
    display_name = models.CharField(_("display_name"), max_length=150, unique=True)
    
    class Meta:
        verbose_name = "Tag"
        verbose_name_plural = "Tags"
        ordering = ["display_name"]
    
    def __str__(self):
        return self.display_name

# Venue Class
class Venue(models.Model):
    name = models.CharField(_("name"), max_length=255, unique=True)
    address = models.CharField(_("address"), max_length=255, blank=True)
    lat = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    lng = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    type = models.CharField(
        max_length=10,
        choices=VenueType.choices,
        default=VenueType.ONLINE
    )

    class Meta:
        verbose_name = "Venue"
        verbose_name_plural = "Venues"
    
    def __str__(self):
        return self.name

# Event Class
class Event(models.Model):
    title = models.CharField(_("title"), max_length=255)
    description = models.TextField(blank=True)
    tags = models.ManyToManyField(
        Tag, related_name="event_tags", blank=True)
    venue = models.ForeignKey(
        Venue, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name="event_venue", 
        to_field='name'
    )
    dates = models.TextField()
    price_type = models.CharField(
        max_length=1,
        choices=PriceType.choices,
        default=PriceType.FREE
    )
    status = models.CharField(
        max_length=20,
        choices=EventStatus.choices,
        default=EventStatus.DRAFT
    )
    ticket_url = models.URLField(blank=True, null=True)
    organiser = models.ForeignKey(
        Organiser, 
        on_delete=models.SET_NULL, 
        related_name="event_organiser", 
        null=True, 
        blank=True, 
        help_text="Account (organiser) that created this event"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = 'Event'
        verbose_name_plural = 'Events'
        ordering = ["-published_at", "-created_at"]

    def __str__(self):
        return self.title

# EventMedia Class
class EventMedia(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="media")
    url = models.URLField(max_length=1024, blank=True, null=True)
    alt_text = models.CharField(_("alt_text"), max_length=255, blank=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "Media"
        verbose_name_plural = "Media"
        ordering = ["sort_order"]

    def __str__(self):
        return f"{self.event.title} - media #{self.sort_order}"