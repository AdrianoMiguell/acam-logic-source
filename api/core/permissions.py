from rest_framework import permissions

class IsAdminUserCustom(permissions.BasePermission):
    """
    Permite acesso apenas a usuários autenticados com perfil ADMIN ou is_staff/is_superuser.
    """
    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (getattr(request.user, 'perfil', None) == 'ADMIN' or request.user.is_staff or request.user.is_superuser)
        )
