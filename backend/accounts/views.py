from django.contrib.auth import get_user_model
from rest_framework import permissions, viewsets, status
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
from rest_framework.response import Response
from .serializers import AccountSerializer, CustomTokenObtainPairSerializer, RegistrationSerializer
from .models import User, Organiser, Admin
from .email_service import EmailService
from rest_framework_simplejwt.views import TokenObtainPairView


Account = get_user_model()


# Create your views here.
class AccountViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to list, retrieve, update, and delete Account objects.
    
    Requires authentication.
    """
    queryset = Account.objects.all().order_by('-date_joined')
    serializer_class = AccountSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [SearchFilter]
    search_fields = ['display_name', 'email']

    def get_queryset(self):
        """
        Return only active accounts.
        """
        qs = super().get_queryset()
        return qs.filter(is_active=True)

    def destroy(self, request, *args, **kwargs):
        """
        Soft-delete: mark is_active=False instead of hard deleting.

        Only the account owner or admin can deactivate an account.
        """
        instance = self.get_object()

        if request.user != instance and not request.user.is_superuser:
            return Response(
                {"detail": "You do not have permission to perform this action."}, 
                status=status.HTTP_403_FORBIDDEN
            )

        # soft-delete
        instance.is_active = False
        instance.save(update_fields=["is_active"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class RegistrationViewSet(viewsets.ModelViewSet):
    """
    This endpoint provides actions to create Account objects.
    Returns the created Account object.

    Does not require authentication.
    """
    queryset = Account.objects.none()
    serializer_class = RegistrationSerializer
    permission_classes = [permissions.AllowAny]

    @action(detail=False, methods=["post"], url_path="register")
    def register(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        account = serializer.save()
        return Response(AccountSerializer(account, context={'request': request}).data, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=["post"], url_path="verify-email")
    def verify_email(self, request):
        """Verify email using token from email link"""
        token = request.data.get('token')
        if not token:
            return Response(
                {"error": "Token is required"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        success, message = EmailService.verify_email_token(token)
        
        if success:
            return Response(
                {"message": message}, 
                status=status.HTTP_200_OK
            )
        else:
            return Response(
                {"error": message}, 
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=False, methods=["post"], url_path="resend-verification")
    def resend_verification(self, request):
        """Resend verification email if user didn't receive it"""
        email = request.data.get('email')
        if not email:
            return Response(
                {"error": "Email is required"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            user = Account.objects.get(email=email)
            if user.email_verified:
                return Response(
                    {"error": "Email is already verified"}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            success = EmailService.send_verification_email(user)
            if success:
                return Response(
                    {"message": "Verification email sent"}, 
                    status=status.HTTP_200_OK
                )
            else:
                return Response(
                    {"error": "Failed to send verification email"}, 
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
        except Account.DoesNotExist:
            return Response(
                {"error": "User not found"}, 
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=False, methods=["post"], url_path="forgot-password")
    def forgot_password(self, request):
        """Send password reset email"""
        email = request.data.get('email')
        if not email:
            return Response(
                {"error": "Email is required"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            user = Account.objects.get(email=email)
            success = EmailService.send_password_reset_email(user)
            
            # Always return success message for security (don't reveal if user exists)
            return Response(
                {"message": "If an account with this email exists, a password reset link has been sent"}, 
                status=status.HTTP_200_OK
            )
        except Account.DoesNotExist:
            # Return same message for security
            return Response(
                {"message": "If an account with this email exists, a password reset link has been sent"}, 
                status=status.HTTP_200_OK
            )
    
    @action(detail=False, methods=["post"], url_path="reset-password")
    def reset_password(self, request):
        """Reset password using token from email link"""
        token = request.data.get('token')
        new_password = request.data.get('new_password')
        
        if not token or not new_password:
            return Response(
                {"error": "Token and new password are required"}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        success, message = EmailService.reset_password(token, new_password)
        
        if success:
            return Response(
                {"message": message}, 
                status=status.HTTP_200_OK
            )
        else:
            return Response(
                {"error": message}, 
                status=status.HTTP_400_BAD_REQUEST
            )


class UserViewSet(viewsets.ReadOnlyModelViewSet):
    """
    This read-only endpoint lists Account objects with the role, USER.
    
    Requires authentication.
    """
    queryset = User.objects.all()
    serializer_class = AccountSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [SearchFilter]
    search_fields = ['display_name', 'email']


class OrganiserViewSet(viewsets.ReadOnlyModelViewSet):
    """
    This read-only endpoint lists Account objects with the role, ORGANISER.
    
    Requires authentication.
    """
    queryset = Organiser.objects.all()
    serializer_class = AccountSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [SearchFilter]
    search_fields = ['display_name', 'email', 'organiser_profile__organisation_name']


class AdminViewSet(viewsets.ReadOnlyModelViewSet):
    """
    This read-only endpoint lists Account objects with the role, ADMIN
    
    Requires authentication.
    """
    queryset = Admin.objects.all()
    serializer_class = AccountSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [SearchFilter]
    search_fields = ['display_name', 'email']


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
