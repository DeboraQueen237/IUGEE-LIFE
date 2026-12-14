from django.urls import path
from .views import AnnouncementListCreateView, OpportunityListCreateView

urlpatterns = [
    path("announcements/", AnnouncementListCreateView.as_view(), name="announcement-list-create"),
    path("opportunities/", OpportunityListCreateView.as_view(), name="opportunity-list-create"),
]
