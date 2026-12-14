from rest_framework import generics, serializers
from apps.accounts.permissions import IsClubOfficerOrGovernance, IsCoordinatorOrAdmin
from .models import Intervention, Professional


class ProfessionalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Professional
        fields = "__all__"


class InterventionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Intervention
        fields = "__all__"


class ProfessionalListCreateView(generics.ListCreateAPIView):
    queryset = Professional.objects.all()
    serializer_class = ProfessionalSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsCoordinatorOrAdmin()]
        return [IsClubOfficerOrGovernance()]


class InterventionListCreateView(generics.ListCreateAPIView):
    queryset = Intervention.objects.select_related("professional", "event").all()
    serializer_class = InterventionSerializer
    permission_classes = [IsClubOfficerOrGovernance]
