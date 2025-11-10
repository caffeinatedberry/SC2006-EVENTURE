import logging
from django.dispatch import receiver
from django.db.models.signals import post_save
from .models import Account, Role, UserProfile, OrganiserProfile

logger = logging.getLogger(__name__)


@receiver(post_save, sender=Account)
def create_profile(sender, instance: Account, created: bool, **kwargs):
    """
    When an Account object is created, create profiles for Users and Organisers
    """
    if not created:
        return

    try:
        if instance.role == Role.ORGANISER:
            OrganiserProfile.objects.get_or_create(account=instance)
        elif instance.role == Role.USER:
            UserProfile.objects.get_or_create(account=instance)
    except Exception:
        logger.exception("Failed to create profile for account id=%s, and role=%s", instance.pk, instance.role)
