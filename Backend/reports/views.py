from datetime import date as current_date

from django.http import FileResponse
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import UserProfile

from .models import ReportEntry
from .services import (
    WeeklyReportExportError,
    build_weekly_docx_context,
    get_week_entries_for_profile,
    render_weekly_docx_from_template,
    resolve_week_no,
    resolve_weekly_template_path,
)
from .utils import compute_week_covered_range, compute_week_no, format_hours


class WeeklyReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = UserProfile.objects.filter(user=request.user).first()
        if not profile:
            return Response(
                {'detail': 'Profile is required before requesting weekly reports.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        week_no_param = request.query_params.get('week_no')
        if week_no_param is None:
            week_no = compute_week_no(
                report_entry_date=current_date.today(),
                ojt_start_date=profile.ojt_start_date,
                starting_week_no=profile.starting_week_no,
            )
        else:
            try:
                week_no = int(week_no_param)
            except (TypeError, ValueError):
                return Response({'week_no': ['week_no must be an integer.']}, status=status.HTTP_400_BAD_REQUEST)

        if week_no < profile.starting_week_no:
            return Response(
                {'week_no': [f'week_no must be >= starting_week_no ({profile.starting_week_no}).']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        week_start, week_end = compute_week_covered_range(
            ojt_start_date=profile.ojt_start_date,
            week_no=week_no,
            starting_week_no=profile.starting_week_no,
        )

        entries = ReportEntry.objects.filter(
            user=request.user,
            date__gte=week_start,
            date__lte=week_end,
        ).order_by('date', 'start_time')

        grouped = {}
        total_minutes = 0

        for entry in entries:
            date_key = entry.date.isoformat()
            if date_key not in grouped:
                grouped[date_key] = {
                    'date': date_key,
                    'computed_week_no': compute_week_no(
                        report_entry_date=entry.date,
                        ojt_start_date=profile.ojt_start_date,
                        starting_week_no=profile.starting_week_no,
                    ),
                    'total_minutes': 0,
                    'total_hours': 0.0,
                    'entries': [],
                }

            grouped[date_key]['entries'].append(
                {
                    'id': entry.id,
                    'date': entry.date.isoformat(),
                    'start_time': entry.start_time.strftime('%H:%M'),
                    'end_time': entry.end_time.strftime('%H:%M'),
                    'work_accomplished': entry.work_accomplished,
                    'duration_minutes': entry.duration_minutes,
                    'duration_hours': format_hours(entry.duration_minutes),
                    'computed_week_no': compute_week_no(
                        report_entry_date=entry.date,
                        ojt_start_date=profile.ojt_start_date,
                        starting_week_no=profile.starting_week_no,
                    ),
                }
            )

            grouped[date_key]['total_minutes'] += entry.duration_minutes
            total_minutes += entry.duration_minutes

        grouped_entries = []
        for group in grouped.values():
            group['total_hours'] = format_hours(group['total_minutes'])
            grouped_entries.append(group)

        response_payload = {
            'week_no': week_no,
            'starting_week_no': profile.starting_week_no,
            'ojt_start_date': profile.ojt_start_date.isoformat(),
            'week_covered_start_date': week_start.isoformat(),
            'week_covered_end_date': week_end.isoformat(),
            'totals': {
                'total_minutes': total_minutes,
                'total_hours': format_hours(total_minutes),
                'entry_count': len(entries),
            },
            'grouped_entries_by_date': grouped_entries,
        }
        return Response(response_payload, status=status.HTTP_200_OK)


class WeeklyReportDocxExportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile = UserProfile.objects.filter(user=request.user).first()
        if not profile:
            return Response(
                {'detail': 'Profile is required before exporting weekly reports.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        week_no_param = request.query_params.get('week_no')
        try:
            week_no = resolve_week_no(profile, week_no_param)
        except ValueError as exc:
            return Response({'week_no': [str(exc)]}, status=status.HTTP_400_BAD_REQUEST)

        week_start, week_end, entries = get_week_entries_for_profile(request.user, profile, week_no)
        context = build_weekly_docx_context(profile, week_no, week_start, week_end, entries)

        try:
            template_path = resolve_weekly_template_path()
            stream = render_weekly_docx_from_template(template_path, context)
        except WeeklyReportExportError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        file_name = f'weekly-work-report-week-{week_no}.docx'
        return FileResponse(
            stream,
            as_attachment=True,
            filename=file_name,
            content_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        )
