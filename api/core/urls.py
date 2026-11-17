from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import SocioViewSet, ParceiroViewSet, BeneficioViewSet, DashboardAssociacaoView
from .views_auth import RegistroView, MeView, UsuarioViewSet

router = DefaultRouter()
router.register(r'socios', SocioViewSet, basename='socio')
router.register(r'parceiros', ParceiroViewSet, basename='parceiro')
router.register(r'beneficios', BeneficioViewSet, basename='beneficio')
router.register(r'usuarios', UsuarioViewSet, basename='usuario')

urlpatterns = [
    path('', include(router.urls)),
    path('dashboard/', DashboardAssociacaoView.as_view(), name='dashboard-associacao'),
    # Auth endpoints
    path('auth/login/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/registro/', RegistroView.as_view(), name='registro'),
    path('auth/me/', MeView.as_view(), name='me'),
]
