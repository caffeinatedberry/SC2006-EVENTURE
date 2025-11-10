from django.contrib import admin
from .models import Notification

# Register your models here.
@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ['id', 'type', 'account', 'event', 'created_at', 'read']
    list_filter = ['type', 'event', 'read']
    search_fields = ['message']
