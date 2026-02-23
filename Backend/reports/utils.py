from datetime import date, timedelta


def compute_week_no(report_entry_date: date, ojt_start_date: date, starting_week_no: int = 1) -> int:
    """
    computed_week_no = floor((report_entry.date - ojt_start_date) / 7) + starting_week_no
    """
    day_delta = (report_entry_date - ojt_start_date).days
    week_offset = day_delta // 7
    return week_offset + int(starting_week_no)


def compute_week_covered_range(ojt_start_date: date, week_no: int, starting_week_no: int = 1) -> tuple[date, date]:
    """
    Returns week range aligned to trainee's OJT start date.
    """
    week_index = int(week_no) - int(starting_week_no)
    week_start = ojt_start_date + timedelta(days=week_index * 7)
    week_end = week_start + timedelta(days=6)
    return week_start, week_end


def format_hours(minutes: int) -> float:
    return round(minutes / 60.0, 2)
