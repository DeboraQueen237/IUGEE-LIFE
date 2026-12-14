from django.urls import path
from .views import ClubApproveView, ClubCoordinatorReviewView, ClubDetailView, ClubListCreateView

urlpatterns = [
    path("", ClubListCreateView.as_view(), name="club-list-create"),
    path("<int:pk>/", ClubDetailView.as_view(), name="club-detail"),
    path("<int:pk>/review/", ClubCoordinatorReviewView.as_view(), name="club-review"),
    path("<int:pk>/approve/", ClubApproveView.as_view(), name="club-approve"),
]
