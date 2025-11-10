from datetime import timedelta
from django.test import TestCase
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient
from event.models import Event
from notifications.models import Notification, NotificationType

UserModel = get_user_model()


class ModelsAndManagersTests(TestCase):
    def setUp(self):
        self.u1 = UserModel.objects.create_account(
            email="u1@example.com", password="password")
        self.u2 = UserModel.objects.create_account(
            email="u2@example.com", password="password")
        self.event = Event.objects.create(
            title="Test Event", description="Test Event Description")
        now = timezone.now()

        # deliver_at = None (should be visible) and no event
        self.n1 = Notification.objects.create(
            type=NotificationType.SYSTEM,
            account=self.u1,
            message="no deliver_at",
        )
        # deliver_at in the past (should be visible)
        self.n2 = Notification.objects.create(
            type=NotificationType.EVENT_UPDATED,
            account=self.u1,
            event=self.event,
            message="past",
            deliver_at=now - timedelta(hours=1),
        )
        # deliver_at in the future (should NOT be visible via for_user())
        self.n3 = Notification.objects.create(
            type=NotificationType.EVENT_UPDATED,
            account=self.u1,
            event=self.event,
            message="future",
            deliver_at=now + timedelta(days=1),
        )
        # another user's notif
        self.n4 = Notification.objects.create(
            type=NotificationType.SYSTEM,
            account=self.u2,
            message="other user",
        )

    def test_for_user_filters(self):
        qs = Notification.objects.for_user(self.u1)
        ids = set(qs.values_list("id", flat=True))
        # should include n1 and n2, but not n3 nor n4
        self.assertIn(self.n1.id, ids)
        self.assertIn(self.n2.id, ids)
        self.assertNotIn(self.n3.id, ids)
        self.assertNotIn(self.n4.id, ids)

    def test_unread_for_user_and_mark_all_read(self):
        unread = Notification.objects.unread_for_user(self.u1)
        self.assertEqual(unread.count(), 2)  # n1 and n2
        updated = Notification.objects.mark_all_read_for_user(self.u1)
        # should return number updated
        self.assertEqual(updated, 2)
        # all notifications should now be marked as read
        self.assertEqual(
            Notification.objects.unread_for_user(self.u1).count(), 0)

    def test_create_for_user_and_mark_as_read(self):
        new = Notification.objects.create_for_user(
            user=self.u1,
            type=NotificationType.REMINDER,
            message="remind me",
            event=self.event,
            link_url="https://example.com",
        )
        self.assertIsInstance(new, Notification)
        self.assertFalse(new.read)
        new.mark_as_read()
        self.assertTrue(Notification.objects.get(pk=new.pk).read)


class NotificationViewsetTests(TestCase):
    def setUp(self):
        self.client: APIClient = APIClient()
        self.u1 = UserModel.objects.create_account(
            email="u1@example.com", password="password")
        self.u2 = UserModel.objects.create_account(
            email="u2@example.com", password="password")
        self.event = Event.objects.create(
            title="Test Event", description="Test Event Description")
        now = timezone.now()

        # notifications for u1 (visible)
        self.n1 = Notification.objects.create(
            type=NotificationType.SYSTEM,
            account=self.u1,
            event=self.event,
            message="n1",
            deliver_at=None,
        )
        self.n2 = Notification.objects.create(
            type=NotificationType.EVENT_CANCELLED,
            account=self.u1,
            event=self.event,
            message="n2",
            deliver_at=None,
        )
        # future notification (not visible in for_user())
        self.n_future = Notification.objects.create(
            type=NotificationType.EVENT_POSTPONED,
            account=self.u1,
            event=self.event,
            message="future",
            deliver_at=now + timedelta(days=1),
        )
        # other user notification
        self.n_other = Notification.objects.create(
            type=NotificationType.SYSTEM,
            account=self.u2,
            event=self.event,
            message="other",
            deliver_at=None,
        )

        # endpoint URLs
        self.list_url = "/api/notifications/"
        self.mark_all_url = "/api/notifications/mark_all_read/"
        self.unread_count_url = "/api/notifications/unread_count/"

    def test_list_requires_authentication(self):
        # unauthenticated requests should be 401
        response = self.client.get(self.list_url)
        self.assertIn(response.status_code,
                      (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))

    def test_list_returns_only_for_user(self):
        # authenticated requests should be 200
        self.client.force_authenticate(self.u1)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # check results include n1 and n,2 but not n_future and other user
        data = response.json()
        ids = {item["id"] for item in data.get("results", [])}
        self.assertIn(self.n1.id, ids)
        self.assertIn(self.n2.id, ids)
        self.assertNotIn(self.n_future.id, ids)
        self.assertNotIn(self.n_other.id, ids)

    def test_mark_read_for_single_notification(self):
        self.client.force_authenticate(self.u1)
        url = f"/api/notifications/{self.n1.pk}/mark_read/"
        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.n1.refresh_from_db()
        self.assertTrue(self.n1.read)

    def test_mark_all_read_updates_count(self):
        self.client.force_authenticate(self.u1)
        response = self.client.post(self.mark_all_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        # n1 and n2 only
        self.assertEqual(data.get("updated"), 2)
        self.assertEqual(
            Notification.objects.unread_for_user(self.u1).count(), 0)

    def test_unread_count(self):
        self.client.force_authenticate(self.u1)
        response = self.client.get(self.unread_count_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        # only n1 and n2 count (n_future should not visible)
        self.assertEqual(data.get("count"), 2)

    def test_mark_read_does_not_mark_other_users_notification(self):
        # try to mark other user's notification by id (should be 404)
        self.client.force_authenticate(self.u2)
        url = f"/api/notifications/{self.n1.pk}/mark_read/"
        response = self.client.post(url)
        self.assertIn(response.status_code,
                      (status.HTTP_404_NOT_FOUND, status.HTTP_403_FORBIDDEN))
