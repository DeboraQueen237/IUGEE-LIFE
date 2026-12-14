from rest_framework.permissions import BasePermission
from .models import UserRole

GOVERNANCE_ROLES = {
    UserRole.SUPER_ADMIN,
    UserRole.BDE_PRESIDENT,
    UserRole.COORDINATOR,
}

CLUB_OFFICER_ROLES = {
    UserRole.CLUB_PRESIDENT,
    UserRole.CLUB_TREASURER,
}


class IsGovernanceRole(BasePermission):
    """Autorise uniquement Super Admin, BDE/Président et Coordinatrice."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in GOVERNANCE_ROLES
        )


class IsBDEOrAdmin(BasePermission):
    """Autorise la validation institutionnelle finale (BDE / Super Admin)."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in {UserRole.SUPER_ADMIN, UserRole.BDE_PRESIDENT}
        )


class IsCoordinatorOrAdmin(BasePermission):
    """Autorise la coordinatrice ou le super administrateur."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in {UserRole.SUPER_ADMIN, UserRole.COORDINATOR}
        )


class IsClubOfficerOrGovernance(BasePermission):
    """Autorise les responsables de clubs et la gouvernance."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in (GOVERNANCE_ROLES | CLUB_OFFICER_ROLES)
        )


class IsSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == UserRole.SUPER_ADMIN
        )
