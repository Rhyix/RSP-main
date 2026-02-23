from rest_framework import serializers

from .models import ReportEntry


class ReportEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = ReportEntry
        fields = [
            'id',
            'date',
            'start_time',
            'end_time',
            'work_accomplished',
            'duration_minutes',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'duration_minutes', 'created_at', 'updated_at']
