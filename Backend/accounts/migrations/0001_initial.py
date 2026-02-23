from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='UserProfile',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('trainee_full_name', models.CharField(max_length=255)),
                ('trainee_position', models.CharField(default='Student-Intern', max_length=120)),
                ('company_agency', models.CharField(max_length=255)),
                ('supervisor_full_name', models.CharField(max_length=255)),
                ('supervisor_position', models.CharField(max_length=255)),
                ('ojt_start_date', models.DateField()),
                ('starting_week_no', models.PositiveIntegerField(default=1)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                (
                    'user',
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='profile',
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={'ordering': ['-updated_at']},
        ),
    ]
