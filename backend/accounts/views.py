from django.contrib.auth import get_user_model
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
from .serializers import AccountSerializer, CustomTokenObtainPairSerializer, RegistrationSerializer
from .models import User, Organiser, Admin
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
        return Response(AccountSerializer(account).data, status=status.HTTP_201_CREATED)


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
