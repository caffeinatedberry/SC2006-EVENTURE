from django.contrib.auth import get_user_model
from rest_framework import permissions, viewsets
from api.serializers import AccountSerializer


# Create your views here.
class AccountViewSet(viewsets.ModelViewSet):
    Account = get_user_model()
    queryset = Account.objects.all().order_by('-date_joined')
    serializer_class = AccountSerializer
    permission_classes = [permissions.IsAuthenticated]
