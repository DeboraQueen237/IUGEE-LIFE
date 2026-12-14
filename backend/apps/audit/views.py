from rest_framework import generics, serializers
from apps.accounts.permissions import IsGovernanceRole
from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.SerializerMethodField()
    actor_role = serializers.SerializerMethodField()

    class Meta:
        model = AuditLog
        fields = [
            "id",
            "actor",
            "actor_email",
            "actor_role",
            "action",
            "entity_type",
            "entity_id",
            "summary",
            "metadata",
            "timestamp",
        ]
        read_only_fields = fields

    def get_actor_email(self, obj):
        return obj.actor.email if obj.actor else "system@keycelife.cm"

    def get_actor_role(self, obj):
        return obj.actor.role if obj.actor else "system"


class AuditLogListView(generics.ListAPIView):
    queryset = AuditLog.objects.select_related("actor").all()
    serializer_class = AuditLogSerializer
    permission_classes = [IsGovernanceRole]

    def get_queryset(self):
        qs = super().get_queryset()
        entity_type = self.request.query_params.get("entity_type")
        action = self.request.query_params.get("action")
        if entity_type:
            qs = qs.filter(entity_type=entity_type)
        if action:
            qs = qs.filter(action__icontains=action)
        return qs
