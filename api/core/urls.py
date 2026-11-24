from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    SocioViewSet,
    ParceiroViewSet,
    BeneficioViewSet,
    MensalidadeViewSet,
    ConfiguracaoViewSet,
    DashboardAssociacaoView,
)
from .views_auth import RegistroView, MeView, UsuarioViewSet, CustomTokenObtainPairView

router = DefaultRouter()
router.register(r'socios', SocioViewSet, basename='socio')
router.register(r'parceiros', ParceiroViewSet, basename='parceiro')
router.register(r'beneficios', BeneficioViewSet, basename='beneficio')
router.register(r'mensalidades', MensalidadeViewSet, basename='mensalidade')
router.register(r'usuarios', UsuarioViewSet, basename='usuario')
router.register(r'configuracoes', ConfiguracaoViewSet, basename='configuracao')


urlpatterns = [
    path('', include(router.urls)),
    path('dashboard/', DashboardAssociacaoView.as_view(), name='dashboard-associacao'),
    # Auth endpoints
    path('auth/login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/registro/', RegistroView.as_view(), name='registro'),
    path('auth/me/', MeView.as_view(), name='me'),
]
