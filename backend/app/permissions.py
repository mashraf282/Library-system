from rest_framework.permissions import BasePermission

class IsAdminOrSelf(BasePermission):
    def has_object_permission(self, request, view, obj):
        # true if the requester is staff, or obj is the requester
        return (request.user.is_staff or request.user == obj)
