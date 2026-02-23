from datetime import date, time

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import UserProfile

from .models import ReportEntry
from .utils import compute_week_covered_range, compute_week_no


User = get_user_model()


class WeekComputationUtilsTests(TestCase):
    def test_compute_week_no_with_starting_week_one(self):
        ojt_start = date(2026, 1, 21)
        self.assertEqual(compute_week_no(date(2026, 1, 21), ojt_start, 1), 1)
        self.assertEqual(compute_week_no(date(2026, 1, 27), ojt_start, 1), 1)
        self.assertEqual(compute_week_no(date(2026, 1, 28), ojt_start, 1), 2)

    def test_compute_week_no_with_custom_starting_week(self):
        ojt_start = date(2026, 1, 21)
        self.assertEqual(compute_week_no(date(2026, 1, 21), ojt_start, 5), 5)
        self.assertEqual(compute_week_no(date(2026, 1, 28), ojt_start, 5), 6)

    def test_compute_week_covered_range_aligned_to_ojt_start(self):
        ojt_start = date(2026, 1, 21)
        start, end = compute_week_covered_range(ojt_start, week_no=2, starting_week_no=1)
        self.assertEqual(start, date(2026, 1, 28))
        self.assertEqual(end, date(2026, 2, 3))


class WeeklyReportEndpointTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='ojtuser', email='ojt@example.com', password='StrongPass1!')
        self.client.force_authenticate(user=self.user)

        self.profile = UserProfile.objects.create(
            user=self.user,
            trainee_full_name='OJT User',
            trainee_position='Student-Intern',
            company_agency='DILG - CAR',
            supervisor_full_name='Supervisor Name',
            supervisor_position='Information System Analyst III',
            ojt_start_date=date(2026, 1, 21),
            starting_week_no=1,
        )

        # Week 1 entries (Jan 21-27)
        ReportEntry.objects.create(
            user=self.user,
            date=date(2026, 1, 21),
            start_time=time(8, 0),
            end_time=time(9, 0),
            work_accomplished='Week 1 task A',
        )
        ReportEntry.objects.create(
            user=self.user,
            date=date(2026, 1, 22),
            start_time=time(9, 0),
            end_time=time(10, 30),
            work_accomplished='Week 1 task B',
        )

        # Week 2 entry (Jan 28-Feb 3)
        ReportEntry.objects.create(
            user=self.user,
            date=date(2026, 1, 28),
            start_time=time(8, 0),
            end_time=time(8, 30),
            work_accomplished='Week 2 task A',
        )

    def test_weekly_endpoint_returns_grouped_entries_for_requested_week(self):
        response = self.client.get('/api/reports/weekly/?week_no=1')
        self.assertEqual(response.status_code, 200)

        data = response.json()
        self.assertEqual(data['week_no'], 1)
        self.assertEqual(data['week_covered_start_date'], '2026-01-21')
        self.assertEqual(data['week_covered_end_date'], '2026-01-27')
        self.assertEqual(data['totals']['entry_count'], 2)
        self.assertEqual(data['totals']['total_minutes'], 150)
        self.assertEqual(len(data['grouped_entries_by_date']), 2)

    def test_weekly_endpoint_respects_custom_starting_week_no(self):
        self.profile.starting_week_no = 5
        self.profile.save(update_fields=['starting_week_no'])

        response = self.client.get('/api/reports/weekly/?week_no=5')
        self.assertEqual(response.status_code, 200)

        data = response.json()
        self.assertEqual(data['week_covered_start_date'], '2026-01-21')
        self.assertEqual(data['week_covered_end_date'], '2026-01-27')
        self.assertEqual(data['totals']['entry_count'], 2)
