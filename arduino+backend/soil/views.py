from django.utils import timezone
from datetime import timedelta

from django.contrib.auth import authenticate, get_user_model
from rest_framework.authtoken.models import Token
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from .models import SoilReading, SensorReading
from .serializers import (
    SoilReadingSerializer,
    SoilReadingCreateSerializer,
    SensorReadingSerializer,
    SensorReadingCreateSerializer,
    SENSOR_VALUE_FIELDS,
)


def user_payload(user):
    name = user.get_full_name() or user.first_name or user.username
    return {
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'name': name,
    }


@api_view(['POST'])
@permission_classes([AllowAny])
def auth_signup(request):
    User = get_user_model()
    email = (request.data.get('email') or '').strip().lower()
    username = (request.data.get('username') or email).strip()
    name = (request.data.get('name') or '').strip()
    password = request.data.get('password') or ''

    if not email:
        return Response({'detail': 'Email is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if not password:
        return Response({'detail': 'Password is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if len(password) < 6:
        return Response({'detail': 'Password must be at least 6 characters.'}, status=status.HTTP_400_BAD_REQUEST)
    if User.objects.filter(username__iexact=username).exists():
        return Response({'detail': 'An account with this username already exists.'}, status=status.HTTP_400_BAD_REQUEST)
    if User.objects.filter(email__iexact=email).exists():
        return Response({'detail': 'An account with this email already exists.'}, status=status.HTTP_400_BAD_REQUEST)

    user = User.objects.create_user(
        username=username,
        email=email,
        password=password,
        first_name=name,
    )
    token, _ = Token.objects.get_or_create(user=user)
    return Response({'token': token.key, 'user': user_payload(user)}, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def auth_login(request):
    User = get_user_model()
    identifier = (request.data.get('username') or request.data.get('email') or '').strip()
    password = request.data.get('password') or ''

    if not identifier or not password:
        return Response({'detail': 'Username/email and password are required.'}, status=status.HTTP_400_BAD_REQUEST)

    user_obj = User.objects.filter(username__iexact=identifier).first()
    if user_obj is None and '@' in identifier:
        user_obj = User.objects.filter(email__iexact=identifier.lower()).first()

    user = authenticate(username=user_obj.username if user_obj else identifier, password=password)
    if user is None:
        return Response({'detail': 'Invalid credentials.'}, status=status.HTTP_400_BAD_REQUEST)

    token, _ = Token.objects.get_or_create(user=user)
    return Response({'token': token.key, 'user': user_payload(user)})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def auth_me(request):
    return Response({'user': user_payload(request.user)})


def read_int_param(request, name, default, min_value=None, max_value=None):
    try:
        value = int(request.query_params.get(name, default))
    except (TypeError, ValueError):
        value = default
    if min_value is not None:
        value = max(value, min_value)
    if max_value is not None:
        value = min(value, max_value)
    return value


def latest_merged_sensor_payload():
    payload = {'id': None, 'timestamp': None, 'source': None}
    newest_timestamp = None
    newest_row = SensorReading.objects.first()

    for field in SENSOR_VALUE_FIELDS:
        row = SensorReading.objects.exclude(**{f'{field}__isnull': True}).first()
        payload[field] = getattr(row, field) if row else None
        if row and (newest_timestamp is None or row.timestamp > newest_timestamp):
            newest_timestamp = row.timestamp
            payload['id'] = row.id

    if newest_timestamp is None:
        return None

    payload['timestamp'] = newest_timestamp.isoformat().replace('+00:00', 'Z')
    payload['source'] = newest_row.source if newest_row else None
    return payload


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def sensor_readings(request):
    if request.method == 'POST':
        serializer = SensorReadingCreateSerializer(data=request.data)
        if serializer.is_valid():
            reading = serializer.save()
            return Response(SensorReadingSerializer(reading).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    limit = read_int_param(request, 'limit', 100, 1, 1000)
    qs = SensorReading.objects.order_by('-timestamp')[:limit]
    serializer = SensorReadingSerializer(reversed(list(qs)), many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def sensor_latest(request):
    payload = latest_merged_sensor_payload()
    if payload is None:
        return Response({'detail': 'No readings yet.'}, status=status.HTTP_404_NOT_FOUND)
    return Response(payload)


# -------------------------------------------------------
# POST  /api/soil/readings/   — Arduino sends data here
# GET   /api/soil/readings/   — Frontend fetches history
# -------------------------------------------------------
@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def soil_readings(request):

    # --- Arduino POSTs a new sensor snapshot ---
    if request.method == 'POST':
        serializer = SoilReadingCreateSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # --- Frontend GETs history ---
    if request.method == 'GET':
        # Optional query params:
        #   ?hours=24   → last 24 hours (default)
        #   ?limit=50   → last N rows
        hours = read_int_param(request, 'hours', 24, 1, 24 * 30)
        limit = read_int_param(request, 'limit', 500, 1, 1000)

        since = timezone.now() - timedelta(hours=hours)
        qs    = SoilReading.objects.filter(timestamp__gte=since).order_by('timestamp')[:limit]

        serializer = SoilReadingSerializer(qs, many=True)
        return Response(serializer.data)


# -------------------------------------------------------
# GET  /api/soil/latest/   — Frontend polls this every 2s
# -------------------------------------------------------
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def soil_latest(request):
    reading = SoilReading.objects.first()   # newest first (see Meta.ordering)
    if reading is None:
        return Response({'detail': 'No readings yet.'}, status=status.HTTP_404_NOT_FOUND)
    serializer = SoilReadingSerializer(reading)
    return Response(serializer.data)


# -------------------------------------------------------
# GET  /api/soil/stats/   — Summary stats for the frontend
# -------------------------------------------------------
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def soil_stats(request):
    hours = read_int_param(request, 'hours', 24, 1, 24 * 30)
    since = timezone.now() - timedelta(hours=hours)
    qs    = SoilReading.objects.filter(timestamp__gte=since)

    if not qs.exists():
        return Response({'detail': 'No data in range.'}, status=status.HTTP_404_NOT_FOUND)

    def avg(field):
        vals = [getattr(r, field) for r in qs if getattr(r, field) is not None]
        return round(sum(vals) / len(vals), 2) if vals else None

    def mn(field):
        vals = [getattr(r, field) for r in qs if getattr(r, field) is not None]
        return round(min(vals), 2) if vals else None

    def mx(field):
        vals = [getattr(r, field) for r in qs if getattr(r, field) is not None]
        return round(max(vals), 2) if vals else None

    pump_on_count = qs.filter(pump_state=True).count()
    total         = qs.count()

    return Response({
        'period_hours':   hours,
        'total_readings': total,
        'pump_on_pct':    round(pump_on_count / total * 100, 1) if total else 0,
        'moisture': {'avg': avg('moisture'), 'min': mn('moisture'), 'max': mx('moisture')},
        'soil_temp': {'avg': avg('soil_temp'), 'min': mn('soil_temp'), 'max': mx('soil_temp')},
        'soil_ph':   {'avg': avg('soil_ph'),   'min': mn('soil_ph'),   'max': mx('soil_ph')},
        'humidity':  {'avg': avg('humidity'),  'min': mn('humidity'),  'max': mx('humidity')},
        'air_temp':  {'avg': avg('air_temp'),  'min': mn('air_temp'),  'max': mx('air_temp')},
        'ec':        {'avg': avg('ec'),        'min': mn('ec'),        'max': mx('ec')},
    })
