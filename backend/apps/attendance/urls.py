from django.urls import path
from .views import (
    EventAttendanceExportCSVView,
    EventAttendanceListView,
    IssueEventQRTokenView,
    ScanAttendanceView,
)

urlpatterns = [
    path("events/<int:event_id>/attendance/qr/", IssueEventQRTokenView.as_view(), name="attendance-qr"),
    path("events/<int:event_id>/attendance/scan/", ScanAttendanceView.as_view(), name="attendance-scan"),
    path("events/<int:event_id>/attendance/", EventAttendanceListView.as_view(), name="attendance-list"),
    path(
        "events/<int:event_id>/attendance/export/",
        EventAttendanceExportCSVView.as_view(),
        name="attendance-export",
    ),
]
