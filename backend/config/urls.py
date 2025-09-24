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
from rest_framework import routers
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)
from api import views


router = routers.DefaultRouter()
router.register(r'accounts', views.AccountViewSet)
router.register(r'users', views.UserViewSet)
router.register(r'organisers', views.OrganiserViewSet)
router.register(r'admins', views.AdminViewSet)
router.register(r'register', views.RegistrationViewSet, basename='register')

urlpatterns = [
    # Automatic URL routing
    path('api/', include(router.urls)),
    # Admin site URL
    path('admin/', admin.site.urls),
    # JWT routes
    path('api/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/token/verify/', TokenVerifyView.as_view(), name='token_verify'),
    # Login URLs for the browsable API
    path('auth/', include('rest_framework.urls', namespace='rest_framework')),
    # Redirect to API root
    path('', RedirectView.as_view(url="api/")),
]
