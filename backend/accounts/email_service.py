from django.core.mail import send_mail
from django.conf import settings
from .email_tokens import EmailVerificationToken, PasswordResetToken
from .models import Account
import logging

logger = logging.getLogger(__name__)


class EmailService:
    """Handles email operations for the app"""
    
    @staticmethod
    def send_verification_email(user: Account) -> bool:
        """Send verification email after user registers"""
        try:
            token_obj = EmailVerificationToken.objects.create(user=user)
            
            # Step 2: Generate the verification URL
            # This creates a link like: http://localhost:3000/verify-email?token=abc123
            verification_url = f"{settings.FRONTEND_URL}/verify-email?token={token_obj.token}"
            
            # Step 3: Create the email content
            subject = "Verify Your Eventure Account"
            message = f"""
            Hi {user.display_name},
            
            Welcome to Eventure! Please verify your email address by clicking the link below:
            
            {verification_url}
            
            This link will expire in 24 hours.
            
            If you didn't create an account with Eventure, please ignore this email.
            
            Best regards,
            The Eventure Team
            """
            
            # Step 4: Send the email using Django's built-in email system
            send_mail(
                subject=subject,
                message=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,  # Raise exception if email fails
            )
            
            logger.info(f"Verification email sent to {user.email}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to send verification email to {user.email}: {str(e)}")
            return False
    
    @staticmethod
    def send_password_reset_email(user: Account) -> bool:
        """Send password reset email to user"""
        try:
            token_obj = PasswordResetToken.objects.create(user=user)
            
            # Step 2: Generate the password reset URL
            reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token_obj.token}"
            
            # Step 3: Create the email content
            subject = "Reset Your Eventure Password"
            message = f"""
            Hi {user.display_name},
            
            You requested to reset your password. Click the link below to reset it:
            
            {reset_url}
            
            This link will expire in 1 hour.
            
            If you didn't request a password reset, please ignore this email.
            
            Best regards,
            The Eventure Team
            """
            
            # Step 4: Send the email
            send_mail(
                subject=subject,
                message=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )
            
            logger.info(f"Password reset email sent to {user.email}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to send password reset email to {user.email}: {str(e)}")
            return False
    
    @staticmethod
    def verify_email_token(token: str) -> tuple[bool, str]:
        """Verify email token and activate user account"""
        try:
            token_obj = EmailVerificationToken.objects.get(token=token)
            
            # Step 2: Check if token is valid (not used, not expired)
            if not token_obj.is_valid:
                if token_obj.is_used:
                    return False, "This verification link has already been used."
                elif token_obj.is_expired:
                    return False, "This verification link has expired."
                else:
                    return False, "Invalid verification link."
            
            # Step 3: Mark token as used (one-time use)
            token_obj.is_used = True
            token_obj.save()
            
            # Step 4: Verify the user's email
            user = token_obj.user
            user.verify_email()  # This method already exists in your Account model!
            
            logger.info(f"Email verified for user {user.email}")
            return True, "Email verified successfully!"
            
        except EmailVerificationToken.DoesNotExist:
            return False, "Invalid verification link."
        except Exception as e:
            logger.error(f"Error verifying email token: {str(e)}")
            return False, "An error occurred during verification."
    
    @staticmethod
    def reset_password(token: str, new_password: str) -> tuple[bool, str]:
        """
        Reset user password using token.
        
        """
        try:
            # Step 1: Find the token in the database
            token_obj = PasswordResetToken.objects.get(token=token)
            
            # Step 2: Check if token is valid
            if not token_obj.is_valid:
                if token_obj.is_used:
                    return False, "This reset link has already been used."
                elif token_obj.is_expired:
                    return False, "This reset link has expired."
                else:
                    return False, "Invalid reset link."
            
            # Step 3: Mark token as used
            token_obj.is_used = True
            token_obj.save()
            
            # Step 4: Reset the password
            user = token_obj.user
            user.set_password(new_password)
            user.save()
            
            logger.info(f"Password reset for user {user.email}")
            return True, "Password reset successfully!"
            
        except PasswordResetToken.DoesNotExist:
            return False, "Invalid reset link."
        except Exception as e:
            logger.error(f"Error resetting password: {str(e)}")
            return False, "An error occurred during password reset."
