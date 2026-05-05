from django.urls import path
from soil import views

urlpatterns = [
    path('api/auth/signup/', views.auth_signup, name='auth-signup'),
    path('api/auth/login/', views.auth_login, name='auth-login'),
    path('api/auth/me/', views.auth_me, name='auth-me'),

    # Live water + irrigation sensor endpoints
    path('api/sensors/readings/', views.sensor_readings, name='sensor-readings'),
    path('api/sensors/latest/', views.sensor_latest, name='sensor-latest'),

    # Arduino POSTs here / Frontend GETs history here
    path('api/soil/readings/', views.soil_readings, name='soil-readings'),

    # Frontend polls this every 2 seconds for live data
    path('api/soil/latest/',   views.soil_latest,   name='soil-latest'),

    # Summary stats (averages, min/max for the last N hours)
    path('api/soil/stats/',    views.soil_stats,    name='soil-stats'),
]
