"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.views.generic.base import RedirectView
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework_simplejwt.views import (
    TokenRefreshView,
    TokenVerifyView,
)
from accounts.views import (
    AccountViewSet,
    CustomTokenObtainPairView,
    UserViewSet,
    OrganiserViewSet,
    AdminViewSet,
    RegistrationViewSet,
)
from event.views import (
    TagViewSet,
    VenueViewSet,
    EventMediaViewSet,
    EventViewSet,
    SavedEventViewSet,
    DismissedEventViewSet,
    EventFeedViewSet,
)
from notifications.views import NotificationViewSet
from api.views import FetchEventsViewSet


router = DefaultRouter()
router.register(r'accounts', AccountViewSet)
router.register(r'users', UserViewSet)
router.register(r'organisers', OrganiserViewSet)
router.register(r'admins', AdminViewSet)
router.register(r'register', RegistrationViewSet, basename='register')
router.register(r'tag', TagViewSet)
router.register(r'venue', VenueViewSet)
router.register(r'media', EventMediaViewSet)
router.register(r'events', EventViewSet)
router.register(r'saved_events', SavedEventViewSet)
router.register(r'dismissed_events', DismissedEventViewSet)
router.register(r'event_feed', EventFeedViewSet, basename='event_feed')
router.register(r'notifications', NotificationViewSet)
router.register(r'fetch_events', FetchEventsViewSet, basename='fetch_events')

urlpatterns = [
    # Automatic URL routing
    path('api/', include(router.urls)),
    # Admin site URL
    path('admin/', admin.site.urls),
    # JWT routes
    path('api/token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/token/verify/', TokenVerifyView.as_view(), name='token_verify'),
    # Login URLs for the browsable API
    path('auth/', include('rest_framework.urls', namespace='rest_framework')),
    # Redirect to API root
    path('', RedirectView.as_view(url="api/")),
    # Swagger routes
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
