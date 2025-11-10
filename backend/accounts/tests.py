from unittest import mock
from django.test import TestCase
from rest_framework import status
from django.contrib.auth import get_user_model
from rest_framework.test import APIRequestFactory, APIClient, force_authenticate
from accounts.models import Admin, Organiser, Role, User
from accounts.serializers import RegistrationSerializer
from accounts.views import AccountViewSet, RegistrationViewSet

UserModel = get_user_model()


class ModelsAndManagersTests(TestCase):
    def test_create_account_requires_email(self):
        """create_account should raise ValueError if email missing"""
        with self.assertRaises(ValueError):
            UserModel.objects.create_account(email=None, password="password")

    def test_create_account_and_properties(self):
        """create_account should set fields, role properties and allow verify_email"""
        acct = UserModel.objects.create_account(
            email="user1@example.com",
            password="password",
            role=Role.USER)

        # test if email is properly set
        self.assertEqual(acct.email, "user1@example.com")

        # test if role is properly set
        self.assertEqual(acct.role, Role.USER)

        # if no display name is provided, display_name is automatically
        # taken from the email address provided
        self.assertEqual(acct.display_name, "user1")

        # check email_verified is False by default
        self.assertFalse(acct.email_verified)
        acct.verify_email()
        self.assertTrue(acct.email_verified)

    def test_proxy_managers_filter_by_role(self):
        """User/Organiser/Admin proxy managers should filter by role"""
        u = UserModel.objects.create_account(
            email="user1@example.com",
            password="password",
            role=Role.USER)
        o = UserModel.objects.create_account(
            email="org1@example.com",
            password="password",
            role=Role.ORGANISER)
        a = UserModel.objects.create_superuser(
            email="admin1@example.com",
            password="password")  # type: ignore

        # ensure proxy model querysets return only their respective accounts
        self.assertIn(u, list(User.objects.all()))
        self.assertNotIn(o, list(User.objects.all()))
        self.assertNotIn(a, list(User.objects.all()))

        self.assertNotIn(u, list(Organiser.objects.all()))
        self.assertIn(o, list(Organiser.objects.all()))
        self.assertNotIn(a, list(Organiser.objects.all()))

        self.assertNotIn(u, list(Admin.objects.all()))
        self.assertNotIn(o, list(Admin.objects.all()))
        self.assertIn(a, list(Admin.objects.all()))


class RegistrationSerializerTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()

    @mock.patch("accounts.email_service.EmailService.send_verification_email", autospec=True)
    def test_user_registration(self, mock_send_verif):
        """Creating a USER should create UserProfile and call EmailService.send_verification_email"""
        data = {
            "display_name": "newuser1",
            "first_name": "John",
            "last_name": "Eventurer",
            "email": "newuser1@example.com",
            "password": "password",
            "role": "U",
        }  # example of payload we send from frontend
        serializer = RegistrationSerializer(
            data=data, context={"request": self.factory.post("/")})
        self.assertTrue(serializer.is_valid(), serializer.errors)
        account = serializer.save()

        self.assertEqual(account.display_name, data["display_name"])
        self.assertEqual(account.first_name, data["first_name"])
        self.assertEqual(account.last_name, data["last_name"])
        self.assertEqual(account.email, data["email"])
        self.assertEqual(account.role, Role.USER)
        # test if UserProfile is created
        self.assertIsNotNone(getattr(account, "user_profile", None))
        mock_send_verif.assert_called_once_with(account)

    @mock.patch("accounts.email_service.EmailService.send_verification_email", autospec=True)
    def test_organiser_registration(self, mock_send_verif):
        """Creating an ORGANISER should create OrganiserProfile and call EmailService.send_verification_email"""
        data = {
            "display_name": "neworganiser1",
            "email": "neworganiser1@example.com",
            "password": "password",
            "role": "O",
        }
        serializer = RegistrationSerializer(
            data=data, context={"request": self.factory.post("/")})
        self.assertTrue(serializer.is_valid(), serializer.errors)
        account = serializer.save()

        self.assertEqual(account.display_name, data["display_name"])
        self.assertEqual(account.email, data["email"])
        self.assertEqual(account.role, Role.ORGANISER)
        # test if OrganiserProfile is created
        self.assertIsNotNone(getattr(account, "organiser_profile", None))
        mock_send_verif.assert_called_once_with(account)


class RegistrationViewSetTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.view = RegistrationViewSet.as_view({'post': 'register'})
        self.verify_view = RegistrationViewSet.as_view(
            {'post': 'verify_email'})
        self.resend_view = RegistrationViewSet.as_view(
            {'post': 'resend_verification'})
        self.forgot_view = RegistrationViewSet.as_view(
            {'post': 'forgot_password'})
        self.reset_view = RegistrationViewSet.as_view(
            {'post': 'reset_password'})
        self.client = APIClient()

    @mock.patch("accounts.email_service.EmailService.send_verification_email", autospec=True)
    def test_register_endpoint_creates_user_account(self, mock_send_verif):
        data = {
            "display_name": "newuser1",
            "first_name": "John",
            "last_name": "Eventurer",
            "email": "newuser1@example.com",
            "password": "password",
            "role": "U",
        }  # example of payload we send from frontend
        request = self.factory.post("/register/register", data, format='json')
        response = self.view(request)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["display_name"], data["display_name"])
        self.assertEqual(response.data["first_name"], data["first_name"])
        self.assertEqual(response.data["last_name"], data["last_name"])
        self.assertEqual(response.data["email"], data["email"])
        self.assertEqual(response.data["role"], Role.USER)
        # test if user_profile is being shown in the response
        self.assertIn("user_profile", response.data)
        mock_send_verif.assert_called_once()

    @mock.patch("accounts.email_service.EmailService.send_verification_email", autospec=True)
    def test_register_endpoint_creates_organiser_account(self, mock_send_verif):
        data = {
            "display_name": "neworganiser1",
            "email": "neworganiser1@example.com",
            "password": "password",
            "role": "O",
        }
        request = self.factory.post("/register/register", data, format='json')
        response = self.view(request)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["display_name"], data["display_name"])
        self.assertEqual(response.data["email"], data["email"])
        self.assertEqual(response.data["role"], Role.ORGANISER)
        # test if user_profile is being shown in the response
        self.assertIn("organiser_profile", response.data)
        mock_send_verif.assert_called_once()


class AccountViewSetTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.u1 = UserModel.objects.create_account(
            email="user1@example.com",
            password="password",
            display_name="user1",
            role=Role.USER)
        self.o1 = UserModel.objects.create_account(
            email="org1@example.com",
            password="password",
            display_name="org1",
            role=Role.ORGANISER)
        self.a1 = UserModel.objects.create_superuser(
            email="admin1@example.com",
            password="password")  # type: ignore

    def test_account_list_requires_authentication(self):
        # unauthenticated requests should be 401
        factory = APIRequestFactory()
        request = factory.get("/accounts/")
        view = AccountViewSet.as_view({'get': 'list'})
        response = view(request)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_account_list_with_authentication(self):
        # authenticated requests should be 200
        factory = APIRequestFactory()
        request = factory.get("/accounts/")
        force_authenticate(request, user=self.u1)
        view = AccountViewSet.as_view({'get': 'list'})
        response = view(request)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # test that the 3 accounts created above are listed
        self.assertEqual(response.data["count"], 3)
