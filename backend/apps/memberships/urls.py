from django.urls import path
from .views import JoinClubView, MyMembershipsView, VerifyMembershipFeeView

urlpatterns = [
    path("clubs/<int:club_id>/join/", JoinClubView.as_view(), name="club-join"),
    path("me/memberships/", MyMembershipsView.as_view(), name="my-memberships"),
    path("memberships/<int:pk>/verify-fee/", VerifyMembershipFeeView.as_view(), name="membership-verify-fee"),
]
