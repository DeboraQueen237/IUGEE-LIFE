from django.urls import path
from .views import ArticleListCreateView, ArticleModerateView

urlpatterns = [
    path("articles/", ArticleListCreateView.as_view(), name="press-article-list-create"),
    path("articles/<int:pk>/moderate/", ArticleModerateView.as_view(), name="press-article-moderate"),
]
