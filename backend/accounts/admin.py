from django.contrib import admin
from .models import Account, UserProfile, OrganiserProfile


# Register your models here.
@admin.register(Account)
class AccountAdmin(admin.ModelAdmin):
    list_display = ['id', 'display_name', 'email', 'date_joined', 'role', 'is_staff', 'is_active']
    list_filter = ['role', 'is_staff', 'is_active']
    search_fields = ['display_name', 'email']


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ['id', 'account_id']


@admin.register(OrganiserProfile)
class OrganiserProfileAdmin(admin.ModelAdmin):
    list_display = ['id', 'account_id', 'organisation_name']
    search_fields = ['organisation_name']
