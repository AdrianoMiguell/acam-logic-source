from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SocioViewSet, ParceiroViewSet, BeneficioViewSet, DashboardAssociacaoView

router = DefaultRouter()
router.register(r'socios', SocioViewSet, basename='socio')
router.register(r'parceiros', ParceiroViewSet, basename='parceiro')
router.register(r'beneficios', BeneficioViewSet, basename='beneficio')

urlpatterns = [
    path('', include(router.urls)),
    # Rota específica que o seu Dashboard vai consumir:
    path('dashboard/', DashboardAssociacaoView.as_view(), name='dashboard-associacao'),
]
