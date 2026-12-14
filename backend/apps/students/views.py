from rest_framework import generics, serializers
from .models import StudentProfile


class StudentProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = StudentProfile
        fields = [
            "id",
            "user",
            "full_name",
            "email",
            "student_code",
            "programme",
            "niveau",
            "contact_opt_in",
            "skills",
            "interests",
            "badges",
            "portfolio_projects",
            "bio",
        ]
        read_only_fields = ["id", "user", "badges"]


class MyTalentPassportView(generics.RetrieveUpdateAPIView):
    serializer_class = StudentProfileSerializer

    def get_object(self):
        profile, _ = StudentProfile.objects.get_or_create(
            user=self.request.user,
            defaults={"student_code": f"KYC-{self.request.user.id:05d}"},
        )
        return profile
