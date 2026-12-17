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
    HomePublicoView,
)
from .views_auth import (
    RegistroView, MeView, UsuarioViewSet, CustomTokenObtainPairView,
    AlterarSenhaView, EsqueciSenhaView, RedefinirSenhaView, TestarEmailView,
    SolicitarVinculoView, ReenviarSolicitacaoPublicaView,
)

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
    path('publico/resumo/', HomePublicoView.as_view(), name='home-publico'),
    # Auth endpoints
    path('auth/login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/registro/', RegistroView.as_view(), name='registro'),
    path('auth/me/', MeView.as_view(), name='me'),
    path('auth/senha/alterar/', AlterarSenhaView.as_view(), name='senha-alterar'),
    path('auth/senha/esqueci/', EsqueciSenhaView.as_view(), name='senha-esqueci'),
    path('auth/senha/redefinir/', RedefinirSenhaView.as_view(), name='senha-redefinir'),
    path('auth/email/testar/', TestarEmailView.as_view(), name='email-testar'),
    path('auth/solicitar-vinculo/', SolicitarVinculoView.as_view(), name='solicitar-vinculo'),
    path('auth/reenviar-solicitacao/', ReenviarSolicitacaoPublicaView.as_view(), name='reenviar-solicitacao'),
]
