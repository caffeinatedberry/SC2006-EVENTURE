from django.db import models
from django.utils.translation import gettext_lazy as _
from django.contrib.auth.models import AbstractUser, BaseUserManager


# Create your models here.
# Role enum
class Role(models.TextChoices):
    USER = "U", "User"
    ORGANISER = "O", "Organiser"
    ADMIN = "A", "Admin"


# Account Controller
class AccountManager(BaseUserManager):
    """
    Custom user model manager where email is the unique identifiers
    for authentication instead of usernames.
    """
    def _create_account(self, email, password, display_name=None, role=Role.USER, **extra_fields):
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
        return self._create_account(email, password, role=Role.ADMIN, **extra_fields)


# Account model
class Account(AbstractUser):
    display_name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    email_verified = models.BooleanField(default=False)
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

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = AccountManager() # type: ignore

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


class User(Account):
    account = models.OneToOneField(
        Account, 
        on_delete=models.CASCADE, 
        related_name="user_account"
    )
    # TODO: saved_event
    # TODO: dismissed_event


class Organiser(Account):
    account = models.OneToOneField(
        Account, 
        on_delete=models.CASCADE, 
        related_name="organiser_account"
    )
    # TODO: created_events


class Admin(Account):
    account = models.OneToOneField(
        Account, 
        on_delete=models.CASCADE, 
        related_name="admin_account"
    )
