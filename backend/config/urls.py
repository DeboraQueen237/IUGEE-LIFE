from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/students/", include("apps.students.urls")),
    path("api/clubs/", include("apps.clubs.urls")),
    path("api/", include("apps.memberships.urls")),
    path("api/events/", include("apps.events.urls")),
    path("api/", include("apps.attendance.urls")),
    path("api/", include("apps.finance.urls")),
    path("api/", include("apps.professionals.urls")),
    path("api/", include("apps.communications.urls")),
    path("api/press/", include("apps.press.urls")),
    path("api/audit/", include("apps.audit.urls")),
]
