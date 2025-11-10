from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin


# Create your models here.
# Role enum
class Role(models.TextChoices):
    USER = "U", "User"
    ORGANISER = "O", "Organiser"
    ADMIN = "A", "Admin"


# Authentication Controller
class AuthManager(BaseUserManager):
    """
    Custom user model manager where email is the unique identifiers
    for authentication instead of usernames.
    """
    def create_account(self, email, password, display_name=None, role=Role.USER, **extra_fields):
        if not email:
            raise ValueError(_("The Email must be set"))
        email = self.normalize_email(email)
        display_name = display_name or email.split("@")[0]
        account = self.model(email=email, display_name=display_name, role=role, **extra_fields)
        account.set_password(password)
        account.save()
        return account

    def create_superuser(self, email, password, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError(_("Superuser must have is_staff=True."))
        if extra_fields.get("is_superuser") is not True:
            raise ValueError(_("Superuser must have is_superuser=True."))
        return self.create_account(email, password, role=Role.ADMIN, **extra_fields)


# Account model
class Account(AbstractBaseUser, PermissionsMixin):
    display_name = models.CharField(
        max_length=150, 
        unique=True, 
        error_messages={
            "unique": _("A user with that username already exists."),
        },
    )
    email = models.EmailField(unique=True)
    first_name = models.CharField(_("first name"), max_length=150, blank=True)
    last_name = models.CharField(_("last name"), max_length=150, blank=True)
    avatar = models.FileField(
        upload_to='avatar/', 
        blank=True, 
        null=True
    )
    role = models.CharField(
        max_length=1, 
        choices=Role.choices, 
        default=Role.USER
    )
    email_verified = models.BooleanField(default=False)
    is_staff = models.BooleanField(
        default=False,
        help_text=_("Designates whether the user can log into this admin site."),
    )
    is_active = models.BooleanField(
        default=True,
        help_text=_(
            "Designates whether this user should be treated as active. "
            "Unselect this instead of deleting accounts."
        ),
    )
    date_joined = models.DateTimeField(default=timezone.now)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = AuthManager()

    class Meta:
        verbose_name = 'Account'
        verbose_name_plural = 'Accounts'

    def verify_email(self):
        self.email_verified = True
        self.save(update_fields=["email_verified"])

    @property
    def is_organiser(self) -> bool:
        return self.role == Role.ORGANISER

    @property
    def is_admin(self) -> bool:
        return self.role == Role.ADMIN


# User Controller, profile & model
class UserManager(models.Manager):
    def get_queryset(self) -> models.QuerySet:
        return super().get_queryset().filter(role=Role.USER)


class UserProfile(models.Model):
    account = models.OneToOneField(
        Account, on_delete=models.CASCADE, related_name="user_profile"
    )
    # TODO: saved_event
    # TODO: dismissed_event


class User(Account):
    objects = UserManager()

    class Meta:
        proxy = True

    @property
    def profile(self):
        return getattr(self, "user_profile", None)


# Organiser Controller, profile & model
class OrganiserManager(models.Manager):
    def get_queryset(self) -> models.QuerySet:
        return super().get_queryset().filter(role=Role.ORGANISER)


class OrganiserProfile(models.Model):
    account = models.OneToOneField(
        Account, on_delete=models.CASCADE, related_name="organiser_profile"
    )
    organisation_name = models.CharField(max_length=255, blank=True)
    # TODO: created_events


class Organiser(Account):
    objects = OrganiserManager()

    class Meta:
        proxy = True

    @property
    def profile(self):
        return getattr(self, "organiser_profile", None)


# Admin Controller, profile & model
class AdminManager(models.Manager):
    def get_queryset(self) -> models.QuerySet:
        return super().get_queryset().filter(role=Role.ADMIN)


class Admin(Account):
    objects = AdminManager()

    class Meta:
        proxy = True
