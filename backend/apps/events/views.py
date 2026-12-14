from django.db import transaction
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsClubOfficerOrGovernance
from apps.audit.models import record_audit
from .models import Event, EventRegistration, EventStatus, RegistrationStatus


class EventSerializer(serializers.ModelSerializer):
    confirmed_count = serializers.SerializerMethodField()
    waitlisted_count = serializers.SerializerMethodField()
    club_name = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            "id",
            "club",
            "club_name",
            "is_bde_event",
            "title",
            "description",
            "starts_at",
            "ends_at",
            "venue",
            "capacity",
            "status",
            "organizer",
            "confirmed_count",
            "waitlisted_count",
            "created_at",
        ]
        read_only_fields = ["id", "organizer", "created_at"]

    def get_confirmed_count(self, obj):
        return obj.registrations.filter(status=RegistrationStatus.CONFIRMED).count()

    def get_waitlisted_count(self, obj):
        return obj.registrations.filter(status=RegistrationStatus.WAITLISTED).count()

    def get_club_name(self, obj):
        return obj.club.name if obj.club else "BDE KEYCE"


class EventListCreateView(generics.ListCreateAPIView):
    queryset = Event.objects.select_related("club", "organizer").all()
    serializer_class = EventSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [IsClubOfficerOrGovernance()]

    def perform_create(self, serializer):
        event = serializer.save(organizer=self.request.user)
        record_audit(
            self.request.user, "EVENT_CREATED", "Event", event.id, f"Événement créé: {event.title}"
        )


class EventRegisterView(APIView):
    """Inscription atomique avec respect strict de la capacité, liste d'attente et anti-doublon."""

    @transaction.atomic
    def post(self, request, pk):
        event = generics.get_object_or_404(Event.objects.select_for_update(), pk=pk)
        if event.status != EventStatus.PUBLISHED:
            return Response(
                {"detail": "Les inscriptions sont fermées pour cet événement."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if EventRegistration.objects.filter(
            event=event, student=request.user
        ).exclude(status=RegistrationStatus.CANCELLED).exists():
            return Response(
                {"detail": "Doublon bloqué : vous êtes déjà inscrit à cet événement."},
                status=status.HTTP_409_CONFLICT,
            )

        confirmed = event.registrations.filter(status=RegistrationStatus.CONFIRMED).count()
        reg_status = (
            RegistrationStatus.CONFIRMED
            if confirmed < event.capacity
            else RegistrationStatus.WAITLISTED
        )
        reg, _ = EventRegistration.objects.update_or_create(
            event=event,
            student=request.user,
            defaults={"status": reg_status},
        )
        return Response(
            {
                "id": reg.id,
                "event": event.id,
                "status": reg.status,
                "registered_at": reg.registered_at,
            },
            status=status.HTTP_201_CREATED,
        )
