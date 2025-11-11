from django.db import models
from datetime import datetime
from django.conf import settings
from django.utils import timezone
from accounts.models import Organiser
from django.utils.translation import gettext_lazy as _


# Get default User model
User = settings.AUTH_USER_MODEL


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
    ONSALE = "ONSALE", "On Sale"
    OFFSALE = "OFFSALE", "Off Sale"
    RESCHEDULED = "RESCHEDULED", "Rescheduled"
    CANCELLED = "CANCELLED", "Cancelled"
    POSTPONED = "POSTPONED", "Postponed"

# VenueType enum
class VenueType(models.TextChoices):
    ONLINE = "ONLINE", "Online"
    INDOOR = "INDOOR", "Indoor"
    OUTDOOR = "OUTDOOR", "Outdoor"
    HYBRID = "HYBRID", "Hybrid"


# Tag Class
class Tag(models.Model):
    slug = models.CharField(_("slug"), max_length=150, unique=True)
    display_name = models.CharField(_("display_name"), max_length=150, unique=True)
    # Fields for imported data from external APIs
    imported = models.BooleanField(default=False)
    import_source = models.CharField(max_length=50, blank=True, null=True)
    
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
    # Fields for imported data from external APIs
    imported = models.BooleanField(default=False)
    import_source = models.CharField(max_length=50, blank=True, null=True)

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
    dates = models.TextField(blank=True)
    times = models.TextField(blank=True)
    price_type = models.CharField(
        max_length=1,
        choices=PriceType.choices,
        default=PriceType.FREE
    )
    status = models.CharField(
        max_length=20,
        choices=EventStatus.choices,
        default=EventStatus.APPROVED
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
    # Fields for imported data from external APIs
    imported = models.BooleanField(default=False)
    import_source = models.CharField(max_length=50, blank=True, null=True)

    class Meta:
        verbose_name = 'Event'
        verbose_name_plural = 'Events'
        ordering = ["-published_at", "-created_at"]

    def __str__(self):
        return f"Event(id={self.pk}, title={self.title})"
    
    def date_list(self):
        """
        Parse `self.dates` (CSV of YYYY-MM-DD) into date objects.
        Returns an empty list if parsing fails.
        """
        if not self.dates:
            return []
        parts = [p.strip() for p in self.dates.split(",") if p.strip()]
        out = []
        for p in parts:
            try:
                # parse date-only strings
                out.append(datetime.strptime(p, "%Y-%m-%d").date())
            except Exception:
                continue
        return out


# EventMedia Class
class EventMedia(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="media")
    url = models.URLField(max_length=1024, blank=True, null=True)
    alt_text = models.CharField(_("alt_text"), max_length=255, blank=True)
    sort_order = models.PositiveIntegerField(default=0)
    # Fields for imported data from external APIs
    imported = models.BooleanField(default=False)
    import_source = models.CharField(max_length=50, blank=True, null=True)

    class Meta:
        verbose_name = "Media"
        verbose_name_plural = "Media"
        ordering = ["sort_order"]

    def __str__(self):
        return f"{self.event.title} - media #{self.sort_order}"


# Saved Events Controller
class SavedEventManager(models.Manager):
    def for_user(self, user):
        return self.filter(user=user).select_related("event", "event__venue").prefetch_related("collections")

    def active_for_user(self, user):
        return self.for_user(user).filter(is_removed=False) # retrieve only non-removed

# SavedEvent Class
class SavedEvent(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="saved_event")
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="saved_by")
    saved_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    reminder_at = models.TextField(null=True, blank=True)
    # for soft-removal
    is_removed = models.BooleanField(default=False)
    removed_at = models.DateTimeField(null=True, blank=True)

    objects = SavedEventManager()

    class Meta:
        verbose_name = "Saved Event"
        verbose_name_plural = "Saved Events"
        unique_together = ("user", "event")
        indexes = [
            models.Index(fields=["user", "saved_at"]),
            models.Index(fields=["event"]),
        ]
        ordering = ["-saved_at"]

    def __str__(self):
        return f"SavedEvent(user={self.user_id}, event={self.event_id})" # type: ignore

    def set_reminder(self, reminder_list):
        """
        Set reminders for specific occurrences of the Saved Event.
        """
        self.reminder_at = reminder_list
        self.save(update_fields=["reminder_at", "updated_at"])
    
    def remove(self, *, soft=True):
        """
        Remove/un-save the event. If soft, mark removed and keep record for undo.
        If not soft, hard-delete.
        """
        if soft:
            self.is_removed = True
            self.removed_at = timezone.now()
            self.save(update_fields=["is_removed", "removed_at", "updated_at"])
        else:
            self.delete()

    def restore(self):
        """Restore a previously removed saved event (undo)."""
        if self.is_removed:
            self.is_removed = False
            self.removed_at = None
            self.save(update_fields=["is_removed", "removed_at", "updated_at"])


# Dismissed Event Controller
class DismissedEventManager(models.Manager):
    def for_user(self, user):
        return self.filter(user=user).select_related("event")

# DismissedEvent Class
class DismissedEvent(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="dismissed_events")
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="dismissed_by")
    dismissed_at = models.DateTimeField(auto_now_add=True)

    objects = DismissedEventManager()

    class Meta:
        verbose_name = "Dismissed Event"
        verbose_name_plural = "Dismissed Events"
        unique_together = ("user", "event")
        indexes = [
            models.Index(fields=["user", "dismissed_at"]),
            models.Index(fields=["event"]),
        ]
        ordering = ["-dismissed_at"]

    def __str__(self):
        return f"DismissedEvent(user={self.user_id}, event={self.event_id})" # type: ignore
