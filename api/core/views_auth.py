from rest_framework import generics, permissions, viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers_auth import (
    RegistroSerializer,
    UsuarioMeSerializer,
    UsuarioGerenciamentoSerializer,
    CustomTokenObtainPairSerializer,
)
from .permissions import IsAdminUserCustom

User = get_user_model()

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class RegistroView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegistroSerializer
    permission_classes = [permissions.AllowAny]


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = UsuarioMeSerializer(request.user)
        return Response(serializer.data)

class UsuarioViewSet(viewsets.ModelViewSet):
    """
    CRUD completo de usuários exclusivo para Administradores.
    Permite listar, alterar status (is_active), perfil (perfil/permissões) e deletar.
    """
    queryset = User.objects.all().order_by('-id')
    serializer_class = UsuarioGerenciamentoSerializer
    permission_classes = [IsAdminUserCustom]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        # Evitar que o próprio admin logado se auto-delete acidentalmente
        if instance.id == request.user.id:
            return Response(
                {"detail": "Você não pode deletar sua própria conta de administrador."},
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().destroy(request, *args, **kwargs)
