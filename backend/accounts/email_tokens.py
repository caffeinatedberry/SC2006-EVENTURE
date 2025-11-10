from django.db import models
from django.conf import settings
from django.utils import timezone
from datetime import timedelta
import uuid


class EmailVerificationToken(models.Model):
    """Stores email verification tokens"""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='email_verification_tokens'
    )
    token = models.UUIDField(default=uuid.uuid4, unique=True)  # Unique random token
    created_at = models.DateTimeField(auto_now_add=True)     # When token was created
    is_used = models.BooleanField(default=False)            # Whether token was used
    
    class Meta:
        verbose_name = "Email Verification Token"
        verbose_name_plural = "Email Verification Tokens"
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Email verification for {self.user.email}"
    
    @property
    def is_expired(self):
        """Check if token is expired (24 hours)"""
        expiry_time = self.created_at + timedelta(hours=settings.EMAIL_VERIFICATION_TOKEN_EXPIRY_HOURS)
        return timezone.now() > expiry_time
    
    @property
    def is_valid(self):
        """Check if token is valid (not used and not expired)"""
        return not self.is_used and not self.is_expired


class PasswordResetToken(models.Model):
    """Stores password reset tokens"""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='password_reset_tokens'
    )
    token = models.UUIDField(default=uuid.uuid4, unique=True)  # Unique random token
    created_at = models.DateTimeField(auto_now_add=True)       # When token was created
    is_used = models.BooleanField(default=False)              # Whether token was used
    
    class Meta:
        verbose_name = "Password Reset Token"
        verbose_name_plural = "Password Reset Tokens"
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Password reset for {self.user.email}"
    
    @property
    def is_expired(self):
        """Check if token is expired (1 hour)"""
        expiry_time = self.created_at + timedelta(hours=settings.PASSWORD_RESET_TOKEN_EXPIRY_HOURS)
        return timezone.now() > expiry_time
    
    @property
    def is_valid(self):
        """Check if token is valid (not used and not expired)"""
        return not self.is_used and not self.is_expired
