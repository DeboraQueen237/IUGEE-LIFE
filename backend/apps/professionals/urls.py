from django.urls import path
from .views import InterventionListCreateView, ProfessionalListCreateView

urlpatterns = [
    path("professionals/", ProfessionalListCreateView.as_view(), name="professional-list-create"),
    path("interventions/", InterventionListCreateView.as_view(), name="intervention-list-create"),
]
