import csv
from django.http import HttpResponse
from rest_framework import generics, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsClubOfficerOrGovernance
from apps.audit.models import record_audit
from apps.events.models import Event
from .models import Attendance, EventQRToken


class AttendanceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.full_name", read_only=True)
    scanned_by_name = serializers.CharField(source="scanned_by.full_name", read_only=True)

    class Meta:
        model = Attendance
        fields = [
            "id",
            "event",
            "student",
            "student_name",
            "scanned_by",
            "scanned_by_name",
            "scanned_at",
            "correction_reason",
        ]
        read_only_fields = fields


class IssueEventQRTokenView(APIView):
    """Émet un jeton QR opaque temporaire pour l'étudiant connecté (zéro PII dans le jeton)."""

    def post(self, request, event_id):
        event = generics.get_object_or_404(Event, pk=event_id)
        qr = EventQRToken.objects.create(event=event, student=request.user)
        return Response(
            {
                "token": qr.token,
                "event_id": event.id,
                "expires_at": qr.expires_at,
                "contains_pii": False,
            },
            status=status.HTTP_201_CREATED,
        )


class ScanAttendanceView(APIView):
    """Pointage QR réservé aux personnes habilitées, anti-doublon et vérification d'expiration."""

    permission_classes = [IsClubOfficerOrGovernance]

    def post(self, request, event_id):
        event = generics.get_object_or_404(Event, pk=event_id)
        token_value = request.data.get("token", "").strip()
        correction_reason = request.data.get("correction_reason", "").strip()

        qr = EventQRToken.objects.select_related("student").filter(
            token=token_value, event=event
        ).first()
        if not qr:
            return Response(
                {"detail": "Jeton QR invalide pour cet événement."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if qr.is_expired and not correction_reason:
            return Response(
                {"detail": "Jeton QR expiré. Générez un nouveau pass ou effectuez une correction motivée."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        existing = Attendance.objects.filter(event=event, student=qr.student).first()
        if existing:
            if not correction_reason:
                return Response(
                    {"detail": "Présence déjà enregistrée pour cet étudiant (doublon bloqué)."},
                    status=status.HTTP_409_CONFLICT,
                )
            existing.correction_reason = correction_reason
            existing.scanned_by = request.user
            existing.save(update_fields=["correction_reason", "scanned_by"])
            record_audit(
                request.user,
                "ATTENDANCE_CORRECTED",
                "Attendance",
                existing.id,
                f"Correction motivée: {correction_reason}",
            )
            return Response(AttendanceSerializer(existing).data, status=status.HTTP_200_OK)

        att = Attendance.objects.create(
            event=event,
            student=qr.student,
            scanned_by=request.user,
            correction_reason=correction_reason,
        )
        record_audit(
            request.user,
            "ATTENDANCE_SCANNED",
            "Attendance",
            att.id,
            f"Présence enregistrée pour événement #{event.id}",
        )
        return Response(AttendanceSerializer(att).data, status=status.HTTP_201_CREATED)


class EventAttendanceListView(generics.ListAPIView):
    serializer_class = AttendanceSerializer
    permission_classes = [IsClubOfficerOrGovernance]

    def get_queryset(self):
        return Attendance.objects.select_related("student", "scanned_by").filter(
            event_id=self.kwargs["event_id"]
        )


class EventAttendanceExportCSVView(APIView):
    permission_classes = [IsClubOfficerOrGovernance]

    def get(self, request, event_id):
        event = generics.get_object_or_404(Event, pk=event_id)
        rows = Attendance.objects.select_related("student", "scanned_by").filter(event=event)
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = f'attachment; filename="presences-event-{event.id}.csv"'
        writer = csv.writer(response)
        writer.writerow(["ID", "Événement", "Participant", "Scanné par", "Horodatage", "Correction"])
        for row in rows:
            writer.writerow([
                row.id,
                event.title,
                row.student.full_name,
                row.scanned_by.full_name,
                row.scanned_at.isoformat(),
                row.correction_reason,
            ])
        return response
