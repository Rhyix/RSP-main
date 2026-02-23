from datetime import datetime

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models


class ReportEntry(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='report_entries')
    date = models.DateField(db_index=True)
    start_time = models.TimeField()
    end_time = models.TimeField()
    work_accomplished = models.TextField()
    duration_minutes = models.PositiveIntegerField(default=0, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', '-start_time']

    def clean(self):
        if self.end_time <= self.start_time:
            raise ValidationError({'end_time': 'End time must be later than start time.'})

    def save(self, *args, **kwargs):
        start_dt = datetime.combine(self.date, self.start_time)
        end_dt = datetime.combine(self.date, self.end_time)
        delta_minutes = int((end_dt - start_dt).total_seconds() // 60)
        self.duration_minutes = max(0, delta_minutes)
        super().save(*args, **kwargs)

    def __str__(self):
        return f'ReportEntry<{self.user_id}:{self.date} {self.start_time}-{self.end_time}>'
