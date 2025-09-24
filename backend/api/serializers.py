from rest_framework import serializers
from django.contrib.auth import get_user_model


class AccountSerializer(serializers.HyperlinkedModelSerializer):
    class Meta:
        model = get_user_model()
        fields = ['id', 'url', 'display_name', 'email', 'date_joined']
