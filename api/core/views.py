from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from .models import Socio, Parceiro, Beneficio, Mensalidade
from .serializers import SocioSerializer, ParceiroSerializer, BeneficioSerializer, MensalidadeSerializer
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend

# CRUDs Padrão
class SocioViewSet(viewsets.ModelViewSet):
    queryset = Socio.objects.all()
    serializer_class = SocioSerializer

    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status']
    search_fields = ['nome', 'email', 'cpf']
    ordering_fields = ['data_cadastro', 'nome']

class ParceiroViewSet(viewsets.ModelViewSet):
    queryset = Parceiro.objects.all()
    serializer_class = ParceiroSerializer
    search_fields = ['nome_empresa', 'ramo_atividade']

class BeneficioViewSet(viewsets.ModelViewSet):
    queryset = Beneficio.objects.all()
    serializer_class = BeneficioSerializer
    filterset_fields = ['parceiro']

class MensalidadeViewSet(viewsets.ModelViewSet):
    queryset = Mensalidade.objects.all()
    serializer_class = MensalidadeSerializer
    filterset_fields = ['status_pagamento', 'socio']
    ordering_fields = ['mes_referencia', 'status_pagamento']


# Endpoint Customizado para o Dashboard de Apresentação
class DashboardAssociacaoView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, format=None):
        # 1. Quantidade de Sócios
        total_socios = Socio.objects.count()
        socios_ativos = Socio.objects.filter(status='ATIVO').count()
        
        # 2. Informações sobre a associação (Dados institucionais)
        sobre_associacao = {
            "nome": "Associação Comunitária da Agrovila Massangano",
            "missão": "Promover o bem-estar, integração e o desenvolvimento socioeconômico dos moradores da Agrovila Massangano.",
            "localizacao": "Agrovila Massangano, Petrolina - PE",
            "total_parceiros_medicos": Parceiro.objects.count()
        }
        
        # 3. Média e Indicadores da Comunidade (Simulação com base nos cadastros atuais)
        # Nota: Você pode evoluir o modelo de Sócios para incluir 'data_nascimento' ou 'renda' no futuro para médias mais complexas
        media_comunidade = {
            "novos_socios_este_mes": Socio.objects.filter(data_cadastro__month=10).count(), # Mês corrente
            "taxa_adesao_ativa_percentual": round((socios_ativos / total_socios * 100), 2) if total_socios > 0 else 0
        }
        
        # Retorno unificado para o front-end alimentar os gráficos/cards
        dados_dashboard = {
            "socios_indicadores": {
                "total": total_socios,
                "ativos": socios_ativos,
                "inativos": total_socios - socios_ativos
            },
            "sobre": sobre_associacao,
            "metricas_comunidade": media_comunidade
        }
        
        return Response(dados_dashboard, status=status.HTTP_OK)
