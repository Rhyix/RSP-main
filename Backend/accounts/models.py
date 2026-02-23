from django.conf import settings
from django.db import models


class UserProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='profile')
    trainee_full_name = models.CharField(max_length=255)
    trainee_position = models.CharField(max_length=120, default='Student-Intern')
    company_agency = models.CharField(max_length=255)
    supervisor_full_name = models.CharField(max_length=255)
    supervisor_position = models.CharField(max_length=255)
    ojt_start_date = models.DateField()
    starting_week_no = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f'Profile<{self.user_id}:{self.trainee_full_name}>'
