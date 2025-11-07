from django.db import models
from django.db.models import F
from django.conf import settings
from django.utils import timezone
from event.models import Event


# Get default User model
User = settings.AUTH_USER_MODEL


# NotificationType enum
class NotificationType(models.TextChoices):
    REMINDER = "REMINDER", "Reminder"
    EVENT_UPDATED = "EVENT_UPDATED", "Event Updated"
    EVENT_CANCELLED = "EVENT_CANCELLED", "Event Cancelled"
    EVENT_POSTPONED = "EVENT_POSTPONED", "Event Postponed"
    SYSTEM = "SYSTEM", "System"


# Notification Controller
class NotificationManager(models.Manager):
    def for_user(self, user):
        return self.filter(account=user).filter(
            models.Q(deliver_at__lte=timezone.now()) |\
            models.Q(deliver_at__isnull=True)
        ).select_related("event").order_by(F('deliver_at').desc(nulls_last=True), F('created_at').desc())

    def mark_all_read_for_user(self, user):
        return self.for_user(user).filter(read=False).update(read=True)
    
    def unread_for_user(self, user):
        return self.for_user(user).filter(read=False)

    def create_for_user(
        self,
        user,
        type: str,
        message: str = "",
        event=None,
        link_url: str = "",
        **extra_fields,
    ):
        obj = self.create(
            type=type,
            account=user,
            event=event,
            message=message,
            link_url=link_url,
            **extra_fields,
        )
        return obj


# Notification Class
class Notification(models.Model):
    type = models.CharField(max_length=32, choices=NotificationType.choices)
    account = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="notifications",
        db_index=True
    )
    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        null=True,
        blank=True
    )
    message = models.TextField(blank=True)
    link_url = models.URLField(max_length=1024, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    deliver_at = models.DateTimeField(null=True, blank=True, db_index=True)
    read = models.BooleanField(default=False, db_index=True)

    objects = NotificationManager()

    class Meta:
        ordering = ["-created_at", "-deliver_at"]

    def __str__(self):
        return f"Notification(id={self.pk}, message='{self.message}')"

    def mark_as_read(self):
        """Mark a notificaton as read by the user."""
        if not self.read:
            self.read = True
            self.save(update_fields=["read"])
