from django.db import models


class SoilReading(models.Model):
    """
    One row = one sensor snapshot from the Arduino.
    All numeric fields use null=True so partial payloads
    (e.g. Uno without NPK sensor) still save cleanly.
    """

    # Timestamp — auto-set by Django when the row is created
    timestamp   = models.DateTimeField(auto_now_add=True, db_index=True)

    # Core moisture (maps directly to your original Arduino value, 0-1023)
    moisture    = models.IntegerField()

    # Soil
    soil_temp   = models.FloatField(null=True, blank=True)   # °C
    soil_ph     = models.FloatField(null=True, blank=True)   # 0-14
    ec          = models.FloatField(null=True, blank=True)   # dS/m

    # NPK (mg/kg)
    nitrogen    = models.IntegerField(null=True, blank=True)
    phosphorus  = models.IntegerField(null=True, blank=True)
    potassium   = models.IntegerField(null=True, blank=True)

    # Ambient
    air_temp    = models.FloatField(null=True, blank=True)   # °C
    humidity    = models.FloatField(null=True, blank=True)   # %
    light       = models.IntegerField(null=True, blank=True) # lux

    # Pump
    pump_state  = models.BooleanField(default=False)

    class Meta:
        ordering = ['-timestamp']   # newest first
        verbose_name        = 'Soil Reading'
        verbose_name_plural = 'Soil Readings'

    def __str__(self):
        return f"SoilReading @ {self.timestamp:%Y-%m-%d %H:%M:%S} | moisture={self.moisture}"


class SensorReading(models.Model):
    """
    One row = one live snapshot from the water-quality and irrigation hardware.
    Fields are optional so separate boards/sketches can post partial readings.
    """

    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    # Water quality
    water_ph = models.FloatField(null=True, blank=True)
    tds = models.FloatField(null=True, blank=True)
    water_level_percent = models.IntegerField(null=True, blank=True)
    water_safe = models.BooleanField(null=True, blank=True)

    # Irrigation
    moisture = models.IntegerField(null=True, blank=True)
    pump_state = models.BooleanField(null=True, blank=True)

    # Source marker such as serial_bridge, esp32, uno_combined
    source = models.CharField(max_length=40, blank=True, default='serial_bridge')

    class Meta:
        ordering = ['-timestamp']
        verbose_name = 'Sensor Reading'
        verbose_name_plural = 'Sensor Readings'

    def __str__(self):
        return f"SensorReading @ {self.timestamp:%Y-%m-%d %H:%M:%S} | source={self.source}"
