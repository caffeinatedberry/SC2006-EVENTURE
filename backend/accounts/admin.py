from django.contrib import admin
from .models import Account


# Register your models here.
@admin.register(Account)
class AccountAdmin(admin.ModelAdmin):
    list_display = ['id', 'display_name', 'email', 'date_joined', 'role', 'is_staff', 'is_active']
