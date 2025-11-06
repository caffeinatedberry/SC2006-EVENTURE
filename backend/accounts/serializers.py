from datetime import timedelta
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Role, UserProfile, OrganiserProfile
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework.exceptions import AuthenticationFailed


Account = get_user_model()


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ['account']


class OrganiserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrganiserProfile
        fields = ['account', 'organisation_name']
        read_only_fields = ['account']


class AccountSerializer(serializers.HyperlinkedModelSerializer):
    user_profile = UserProfileSerializer(read_only=True)
    organiser_profile = OrganiserProfileSerializer(read_only=False)
    organisation_name = serializers.CharField(
        write_only=True, required=False, allow_blank=True
    )
    clear_avatar = serializers.CharField(
        write_only=True, required=False, allow_blank=True
    )

    class Meta:
        model = Account
        fields = ['id', 'url', 'display_name', 'email', 'first_name',
                  'last_name', 'avatar', 'role', 'date_joined', 
                  'user_profile', 'organiser_profile', 'organisation_name', 'clear_avatar']
        read_only_fields = ["id", "email", "role", "email_verified", "date_joined"]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Remove null profile fields so they dont appear in the JSON
        # e.g. user will only have user_profile
        if data.get("user_profile") is None:
            data.pop("user_profile", None)
        if data.get("organiser_profile") is None:
            data.pop("organiser_profile", None)
        # Remove write-only field from representation
        data.pop("organisation_name", None)
        return data
    
    def update(self, instance, validated_data):
        # Handle organisation_name update for organisers
        organisation_name = validated_data.pop('organisation_name', None)
        
        # Handle clear_avatar update
        clear_avatar = validated_data.pop('clear_avatar', None)
        
        # Update the account fields
        instance = super().update(instance, validated_data)
        
        # Update organiser profile if organisation_name is provided and user is an organiser
        if organisation_name is not None and hasattr(instance, 'organiser_profile'):
            organiser_profile = instance.organiser_profile
            organiser_profile.organisation_name = organisation_name
            organiser_profile.save()
        
        # Set avatar to null if clear_avatar is provided
        if clear_avatar is not None and hasattr(instance, 'avatar'):
            try:
                instance.avatar.delete(save=False)
            except Exception:
                pass

            instance.avatar = None
            instance.save(update_fields=['avatar'])
        
        return instance


class RegistrationSerializer(serializers.HyperlinkedModelSerializer):
    role = serializers.ChoiceField(
        choices=Account._meta.get_field("role").choices, required=False)

    class Meta:
        model = Account
        fields = ['url', 'display_name', 'first_name',
                  'last_name', 'email', 'password', 'role']

    def create(self, validated_data):
        role = validated_data.pop(
            "role", None) or Account._meta.get_field("role").default
        if role == Role.ADMIN:
            account = Account.objects.create_superuser(**validated_data)
        else:
            account = Account.objects.create_account(  # type: ignore
                role=role, **validated_data)  # type: ignore
            if role == Role.ORGANISER:
                OrganiserProfile.objects.create(account=account)
            elif role == Role.USER:
                UserProfile.objects.create(account=account)
            
            # send email verification for non-admin users
            if role != Role.ADMIN:
                from .email_service import EmailService
                EmailService.send_verification_email(account)
        return account


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        token['username'] = user.display_name

        return token

    def validate(self, attrs):
        data = super().validate(attrs)

        # Block login for accounts whose email is not verified
        # Allow superusers/staff to bypass if needed for admin access
        if not getattr(self.user, 'email_verified', False) and not (getattr(self.user, 'is_superuser', False) or getattr(self.user, 'is_staff', False)):
            raise AuthenticationFailed('Email not verified. Please verify your email before logging in.', code='email_not_verified')

        data['expiresIn'] = timedelta(minutes=60).seconds  # type: ignore
        data['account'] = {  # type: ignore
            'id': self.user.id,  # type: ignore
            'email': self.user.email,  # type: ignore
            'display_name': self.user.display_name,  # type: ignore
            'role': self.user.role,  # type: ignore
        }

        return data
