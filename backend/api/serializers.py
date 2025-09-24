from rest_framework import serializers
from django.contrib.auth import get_user_model
from accounts.models import AuthManager, Role, UserProfile, OrganiserProfile


Account = get_user_model()


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ['account']


class OrganiserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrganiserProfile
        fields = ['account', 'organisation_name']


class AccountSerializer(serializers.HyperlinkedModelSerializer):
    user_profile = UserProfileSerializer(read_only=True, )
    organiser_profile = OrganiserProfileSerializer(read_only=True)

    class Meta:
        model = Account
        fields = ['id', 'url', 'display_name', 'email', 'date_joined', 'role', 'user_profile', 'organiser_profile']
        read_only_fields = ["id", "email_verified", "date_joined"]
    
    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Remove null profile fields so they dont appear in the JSON
        if data.get("user_profile") is None:
            data.pop("user_profile", None)
        if data.get("organiser_profile") is None:
            data.pop("organiser_profile", None)
        return data


class RegistrationSerializer(serializers.HyperlinkedModelSerializer):
    role = serializers.ChoiceField(choices=Account._meta.get_field("role").choices, required=False)

    class Meta:
        model = Account
        fields = ['url', 'display_name', 'email', 'password', 'role']

    def create(self, validated_data):
        role = validated_data.pop("role", None) or Account._meta.get_field("role").default
        print(">>>", validated_data, role)
        if role == Role.ADMIN:
            account = Account.objects.create_superuser(**validated_data)
        else:
            account = Account.objects.create_account(role=role, **validated_data) # type: ignore
            if role == Role.ORGANISER:
                OrganiserProfile.objects.create(account=account)
            elif role == Role.USER:
                UserProfile.objects.create(account=account)
        return account
