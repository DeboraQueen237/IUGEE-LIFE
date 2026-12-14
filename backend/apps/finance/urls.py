from django.urls import path
from .views import (
    BudgetListView,
    ExpenseApproveView,
    ExpenseListCreateView,
    ExpensePayView,
    ExpenseReviewView,
    TransactionCorrectView,
    TransactionListView,
)

urlpatterns = [
    path("budgets/", BudgetListView.as_view(), name="budget-list"),
    path("expenses/", ExpenseListCreateView.as_view(), name="expense-list-create"),
    path("expenses/<int:pk>/review/", ExpenseReviewView.as_view(), name="expense-review"),
    path("expenses/<int:pk>/approve/", ExpenseApproveView.as_view(), name="expense-approve"),
    path("expenses/<int:pk>/pay/", ExpensePayView.as_view(), name="expense-pay"),
    path("transactions/", TransactionListView.as_view(), name="transaction-list"),
    path("transactions/<int:pk>/correct/", TransactionCorrectView.as_view(), name="transaction-correct"),
]
