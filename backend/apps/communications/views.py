from rest_framework import generics, permissions, serializers
from apps.accounts.permissions import IsClubOfficerOrGovernance
from .models import Announcement, Opportunity


class AnnouncementSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="author.full_name", read_only=True)

    class Meta:
        model = Announcement
        fields = ["id", "title", "body", "target_role", "author", "author_name", "is_published", "created_at"]
        read_only_fields = ["id", "author", "created_at"]


class OpportunitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Opportunity
        fields = "__all__"


class AnnouncementListCreateView(generics.ListCreateAPIView):
    queryset = Announcement.objects.filter(is_published=True)
    serializer_class = AnnouncementSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [IsClubOfficerOrGovernance()]

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class OpportunityListCreateView(generics.ListCreateAPIView):
    queryset = Opportunity.objects.filter(verified=True)
    serializer_class = OpportunitySerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [IsClubOfficerOrGovernance()]
