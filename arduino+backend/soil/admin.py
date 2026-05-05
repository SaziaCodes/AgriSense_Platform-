from django.contrib import admin
from .models import SensorReading, SoilReading


@admin.register(SoilReading)
class SoilReadingAdmin(admin.ModelAdmin):
    list_display  = ('timestamp', 'moisture', 'soil_temp', 'soil_ph',
                     'nitrogen', 'phosphorus', 'potassium',
                     'air_temp', 'humidity', 'light', 'pump_state')
    list_filter   = ('pump_state',)
    ordering      = ('-timestamp',)
    readonly_fields = ('timestamp',)


@admin.register(SensorReading)
class SensorReadingAdmin(admin.ModelAdmin):
    list_display = (
        'timestamp',
        'water_ph',
        'tds',
        'water_level_percent',
        'water_safe',
        'moisture',
        'pump_state',
        'source',
    )
    list_filter = ('water_safe', 'pump_state', 'source')
    ordering = ('-timestamp',)
    readonly_fields = ('timestamp',)
