from django.utils import timezone
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import GOVERNANCE_ROLES, IsGovernanceRole
from apps.audit.models import record_audit
from .models import Article, ModerationStatus, PressCategory


class ArticleSerializer(serializers.ModelSerializer):
    display_author = serializers.SerializerMethodField()

    class Meta:
        model = Article
        fields = [
            "id",
            "display_author",
            "is_anonymous",
            "pseudonym",
            "title",
            "body",
            "category",
            "moderation_status",
            "moderation_note",
            "published_at",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "display_author",
            "moderation_status",
            "moderation_note",
            "published_at",
            "created_at",
        ]

    def get_display_author(self, obj):
        if obj.category == PressCategory.WHISPERS or obj.is_anonymous:
            return obj.pseudonym.strip() or "Étudiant anonyme (modéré)"
        return obj.author.full_name


class ArticleListCreateView(generics.ListCreateAPIView):
    serializer_class = ArticleSerializer

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        qs = Article.objects.select_related("author").all()
        user = self.request.user
        # Les contenus non publiés (y compris KEYCE WHISPERS en attente) ne sont jamais visibles publiquement.
        if not (user and user.is_authenticated and user.role in GOVERNANCE_ROLES):
            qs = qs.filter(moderation_status=ModerationStatus.PUBLISHED)
        category = self.request.query_params.get("category")
        if category:
            qs = qs.filter(category=category)
        return qs

    def perform_create(self, serializer):
        # Tout article (et impérativement KEYCE WHISPERS) démarre en PENDING_MODERATION.
        article = serializer.save(
            author=self.request.user,
            moderation_status=ModerationStatus.PENDING,
        )
        record_audit(
            self.request.user,
            "ARTICLE_SUBMITTED",
            "Article",
            article.id,
            f"Soumission {article.category}: {article.title}",
        )


class ArticleModerateView(APIView):
    """Modération préalable obligatoire et procédure de retrait pour KEYCE PRESS / WHISPERS."""

    permission_classes = [IsGovernanceRole]

    def post(self, request, pk):
        article = generics.get_object_or_404(Article, pk=pk)
        decision = request.data.get("decision", "publish")
        note = request.data.get("note", "").strip()

        if decision == "publish":
            article.moderation_status = ModerationStatus.PUBLISHED
            article.published_at = timezone.now()
            action = "ARTICLE_PUBLISHED"
        elif decision == "retract":
            article.moderation_status = ModerationStatus.RETRACTED
            action = "ARTICLE_RETRACTED"
        else:
            article.moderation_status = ModerationStatus.REJECTED
            action = "ARTICLE_REJECTED"

        article.moderation_note = note
        article.moderated_by = request.user
        article.save(
            update_fields=["moderation_status", "moderation_note", "moderated_by", "published_at"]
        )
        record_audit(
            request.user,
            action,
            "Article",
            article.id,
            f"Décision {decision} ({article.category}): {note}",
        )
        return Response(ArticleSerializer(article).data, status=status.HTTP_200_OK)
