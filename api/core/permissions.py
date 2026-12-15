from rest_framework import permissions


def is_admin_user(user) -> bool:
    """Retorna True se o usuário autenticado possui perfil ADMIN ou privilégios de staff/superuser."""
    return bool(
        user
        and user.is_authenticated
        and (getattr(user, 'perfil', None) == 'ADMIN' or user.is_staff or user.is_superuser)
    )


class IsAdminUserCustom(permissions.BasePermission):
    """
    Permite acesso apenas a usuários autenticados com perfil ADMIN ou is_staff/is_superuser.
    """
    def has_permission(self, request, view):
        return is_admin_user(request.user)


class IsAdminOrReadOnly(permissions.BasePermission):
    """
    Permite leitura (GET, HEAD, OPTIONS) para usuários autenticados,
    e criação/edição/exclusão apenas para administradores.
    """
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in permissions.SAFE_METHODS:
            return True
        return is_admin_user(request.user)
