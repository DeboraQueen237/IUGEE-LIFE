from django.urls import path
from .views import MyTalentPassportView

urlpatterns = [
    path("me/passport/", MyTalentPassportView.as_view(), name="my-talent-passport"),
]
