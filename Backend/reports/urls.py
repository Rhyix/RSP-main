from django.urls import path

from .views import WeeklyReportDocxExportView, WeeklyReportView

urlpatterns = [
    path('weekly/', WeeklyReportView.as_view(), name='reports-weekly'),
    path('weekly/export/docx/', WeeklyReportDocxExportView.as_view(), name='reports-weekly-export-docx'),
]
