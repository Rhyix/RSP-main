from datetime import date as current_date
from io import BytesIO
from pathlib import Path

from django.conf import settings

from accounts.models import UserProfile

from .models import ReportEntry
from .utils import compute_week_covered_range, compute_week_no


class WeeklyReportExportError(Exception):
    pass


def _format_date_long(value):
    return value.strftime('%B %d, %Y').replace(' 0', ' ')


def _format_time_compact(value):
    return f'{value.hour}:{value.minute:02d}'


def _format_time_range(start_time, end_time):
    return f'{_format_time_compact(start_time)} - {_format_time_compact(end_time)}'


def _format_duration_text(minutes):
    safe_minutes = int(minutes or 0)
    hours = safe_minutes // 60
    mins = safe_minutes % 60

    if hours == 0:
        return f'{mins} mins'
    if mins == 0:
        return f'{hours} hour' + ('s' if hours != 1 else '')
    return f'{hours} hour' + ('s' if hours != 1 else '') + f', {mins} mins'


def _format_covered_period(week_start, week_end):
    start_text = week_start.strftime('%B %d').replace(' 0', ' ')
    end_text = week_end.strftime('%B %d, %Y').replace(' 0', ' ')
    return f'{start_text} - {end_text}'


def resolve_week_no(profile: UserProfile, week_no_param):
    if week_no_param in (None, ''):
        week_no = compute_week_no(
            report_entry_date=current_date.today(),
            ojt_start_date=profile.ojt_start_date,
            starting_week_no=profile.starting_week_no,
        )
    else:
        try:
            week_no = int(week_no_param)
        except (TypeError, ValueError) as exc:
            raise ValueError('week_no must be an integer.') from exc

    if week_no < profile.starting_week_no:
        raise ValueError(f'week_no must be >= starting_week_no ({profile.starting_week_no}).')

    return week_no


def get_week_entries_for_profile(user, profile: UserProfile, week_no):
    week_start, week_end = compute_week_covered_range(
        ojt_start_date=profile.ojt_start_date,
        week_no=week_no,
        starting_week_no=profile.starting_week_no,
    )

    entries = ReportEntry.objects.filter(
        user=user,
        date__gte=week_start,
        date__lte=week_end,
    ).order_by('date', 'start_time')

    return week_start, week_end, entries


def build_weekly_docx_context(profile: UserProfile, week_no, week_start, week_end, entries):
    grouped_entries_lookup = {}
    grouped_entries_by_date = []
    total_minutes = 0

    for entry in entries:
        entry_minutes = int(entry.duration_minutes or 0)
        total_minutes += entry_minutes

        date_key = entry.date.isoformat()
        if date_key not in grouped_entries_lookup:
            grouped_entries_lookup[date_key] = {
                'date': _format_date_long(entry.date),
                'entries': [],
            }
            grouped_entries_by_date.append(grouped_entries_lookup[date_key])

        grouped_entries_lookup[date_key]['entries'].append(
            {
                'time_covered': _format_time_range(entry.start_time, entry.end_time),
                'work': entry.work_accomplished,
                'hours_rendered': _format_duration_text(entry_minutes),
            }
        )

    return {
        'trainee_name': profile.trainee_full_name or '-',
        'trainee_position': profile.trainee_position or 'Student-Intern',
        'company_agency': profile.company_agency or '-',
        'week_no': week_no,
        'covered_period': _format_covered_period(week_start, week_end),
        'supervisor_name': profile.supervisor_full_name or '-',
        'supervisor_position': profile.supervisor_position or '-',
        'total_hours': _format_duration_text(total_minutes),
        'grouped_entries_by_date': grouped_entries_by_date,
    }


def resolve_weekly_template_path():
    configured_path = getattr(settings, 'WEEKLY_REPORT_DOCX_TEMPLATE_PATH', '').strip()
    if configured_path:
        template_path = Path(configured_path)
    else:
        template_path = Path(settings.BASE_DIR) / 'templates' / 'report_template.docx'

    if not template_path.exists():
        raise WeeklyReportExportError(f'DOCX template not found at: {template_path}')

    return template_path


def render_weekly_docx_from_template(template_path, context):
    try:
        from docxtpl import DocxTemplate
    except ImportError as exc:
        raise WeeklyReportExportError('docxtpl is not installed on the server.') from exc

    template = DocxTemplate(str(template_path))
    template.render(context)

    output = BytesIO()
    template.save(output)
    output.seek(0)
    return output
