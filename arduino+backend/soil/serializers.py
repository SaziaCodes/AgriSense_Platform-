from rest_framework import serializers
from .models import SoilReading, SensorReading


SENSOR_VALUE_FIELDS = (
    'water_ph',
    'tds',
    'water_level_percent',
    'water_safe',
    'moisture',
    'pump_state',
)


class SoilReadingSerializer(serializers.ModelSerializer):
    class Meta:
        model  = SoilReading
        fields = '__all__'
        read_only_fields = ('id', 'timestamp')


class SoilReadingCreateSerializer(serializers.ModelSerializer):
    """
    Used for POST from Arduino — only the writable sensor fields.
    All fields except moisture are optional so partial hardware
    setups (Uno without all sensors) still work.
    """
    class Meta:
        model  = SoilReading
        fields = [
            'moisture',
            'soil_temp',
            'soil_ph',
            'ec',
            'nitrogen',
            'phosphorus',
            'potassium',
            'air_temp',
            'humidity',
            'light',
            'pump_state',
        ]
        extra_kwargs = {
            'moisture':   {'required': True},
            'soil_temp':  {'required': False},
            'soil_ph':    {'required': False},
            'ec':         {'required': False},
            'nitrogen':   {'required': False},
            'phosphorus': {'required': False},
            'potassium':  {'required': False},
            'air_temp':   {'required': False},
            'humidity':   {'required': False},
            'light':      {'required': False},
            'pump_state': {'required': False},
        }


class SensorReadingSerializer(serializers.ModelSerializer):
    class Meta:
        model = SensorReading
        fields = '__all__'
        read_only_fields = ('id', 'timestamp')


class SensorReadingCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = SensorReading
        fields = [
            'water_ph',
            'tds',
            'water_level_percent',
            'water_safe',
            'moisture',
            'pump_state',
            'source',
        ]
        extra_kwargs = {
            'water_ph': {'required': False},
            'tds': {'required': False},
            'water_level_percent': {'required': False},
            'water_safe': {'required': False},
            'moisture': {'required': False},
            'pump_state': {'required': False},
            'source': {'required': False},
        }

    def validate(self, attrs):
        if not any(attrs.get(field) is not None for field in SENSOR_VALUE_FIELDS):
            raise serializers.ValidationError('Send at least one sensor value.')
        return attrs
