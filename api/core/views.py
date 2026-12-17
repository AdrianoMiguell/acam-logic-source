from django.db import transaction
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import action
from .models import Socio, Parceiro, Beneficio, Mensalidade, Configuracao
from .serializers import (
    SocioSerializer,
    ParceiroSerializer,
    BeneficioSerializer,
    MensalidadeSerializer,
    ConfiguracaoSerializer,
)
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from .permissions import IsAdminOrReadOnly, IsAdminUserCustom, is_admin_user

# CRUDs Padrão
class SocioViewSet(viewsets.ModelViewSet):
    queryset = Socio.objects.all()
    serializer_class = SocioSerializer
    permission_classes = [IsAdminOrReadOnly]

    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status']
    search_fields = ['nome', 'email', 'cpf']
    ordering_fields = ['data_cadastro', 'nome']

    def get_queryset(self):
        if is_admin_user(self.request.user):
            return Socio.objects.all()
        if self.request.user.socio_id:
            return Socio.objects.filter(id=self.request.user.socio_id)
        return Socio.objects.none()

class ParceiroViewSet(viewsets.ModelViewSet):
    queryset = Parceiro.objects.all()
    serializer_class = ParceiroSerializer
    permission_classes = [IsAdminOrReadOnly]
    search_fields = ['nome_empresa', 'ramo_atividade']

class BeneficioViewSet(viewsets.ModelViewSet):
    queryset = Beneficio.objects.all()
    serializer_class = BeneficioSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ['parceiro']

class MensalidadeViewSet(viewsets.ModelViewSet):
    queryset = Mensalidade.objects.all()
    serializer_class = MensalidadeSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ['status_pagamento', 'socio']
    ordering_fields = ['mes_referencia', 'status_pagamento']

    def get_queryset(self):
        if is_admin_user(self.request.user):
            return Mensalidade.objects.all()
        if self.request.user.socio_id:
            return Mensalidade.objects.filter(socio_id=self.request.user.socio_id)
        return Mensalidade.objects.none()


class ConfiguracaoViewSet(viewsets.ModelViewSet):
    queryset = Configuracao.objects.all()
    serializer_class = ConfiguracaoSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['chave', 'nome', 'valor', 'descricao']
    ordering_fields = ['chave', 'created_at', 'updated_at']

    def get_permissions(self):
        # Permite leitura pública de configurações (ex: tema ativo no frontend)
        if self.action in ['list', 'retrieve', 'mapa', 'por_chave'] and self.request.method == 'GET':
            return [AllowAny()]
        return [IsAdminUserCustom()]

    @action(detail=False, methods=['get'])
    def mapa(self, request):
        """Retorna todas as configurações como um mapa chave: valor simples."""
        configs = {c.chave: c.valor for c in Configuracao.objects.all()}
        return Response(configs, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get', 'post'], url_path='chave/(?P<chave>[^/.]+)')
    def por_chave(self, request, chave=None):
        """Busca ou cria/atualiza uma configuração diretamente pela sua chave."""
        if request.method == 'GET':
            try:
                config = Configuracao.objects.get(chave=chave)
                return Response(self.get_serializer(config).data)
            except Configuracao.DoesNotExist:
                return Response({"detail": f"Configuração '{chave}' não encontrada."}, status=status.HTTP_404_NOT_FOUND)
        
        elif request.method == 'POST':
            if 'valor' not in request.data:
                return Response({"detail": "O campo 'valor' é obrigatório."}, status=status.HTTP_400_BAD_REQUEST)
            valor = request.data.get('valor')
            valor_str = '' if valor is None else str(valor)
            nome = request.data.get('nome', '')
            descricao = request.data.get('descricao', '')

            config, created = Configuracao.objects.update_or_create(
                chave=chave,
                defaults={
                    'valor': valor_str,
                    'nome': nome or chave,
                    'descricao': descricao,
                },
            )
            return Response(
                self.get_serializer(config).data,
                status=status.HTTP_200_OK if not created else status.HTTP_201_CREATED,
            )

    @action(detail=False, methods=['post'], url_path='lote')
    def salvar_lote(self, request):
        """Salva múltiplas configurações em uma única transação atômica (evita lock concorrente no SQLite)."""
        itens = request.data.get('itens')
        if not isinstance(itens, list) or not itens:
            return Response(
                {"detail": "Envie uma lista não vazia em 'itens'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        salvos = []
        with transaction.atomic():
            for item in itens:
                if not isinstance(item, dict):
                    continue
                chave = str(item.get('chave') or '').strip().lower()
                if not chave:
                    continue
                valor = item.get('valor')
                valor_str = '' if valor is None else str(valor)
                nome = str(item.get('nome') or chave).strip() or chave
                descricao = str(item.get('descricao') or '').strip()

                cfg, _ = Configuracao.objects.update_or_create(
                    chave=chave,
                    defaults={
                        'valor': valor_str,
                        'nome': nome,
                        'descricao': descricao,
                    },
                )
                salvos.append(cfg)

        return Response(self.get_serializer(salvos, many=True).data, status=status.HTTP_200_OK)



def _montar_sobre_associacao():
    nome_cfg = (
        Configuracao.objects.filter(chave="nome_institucional")
        .values_list("valor", flat=True)
        .first()
    )
    return {
        "nome": (nome_cfg or "").strip() or "Associação Comunitária da Agrovila Massangano",
        "missao": "Promover o bem-estar, integração e o desenvolvimento socioeconômico dos moradores da Agrovila Massangano.",
        "missão": "Promover o bem-estar, integração e o desenvolvimento socioeconômico dos moradores da Agrovila Massangano.",
        "localizacao": "Agrovila Massangano, Petrolina - PE",
        "total_parceiros_medicos": Parceiro.objects.count(),
    }


class HomePublicoView(APIView):
    """Resumo público e seguro (sem dados sensíveis) exibido na página inicial."""
    permission_classes = [AllowAny]

    def get(self, request, format=None):
        agora = timezone.now()
        total_socios = Socio.objects.count()
        socios_ativos = Socio.objects.filter(status='ATIVO').count()
        novos_mes = Socio.objects.filter(
            data_cadastro__year=agora.year,
            data_cadastro__month=agora.month,
        ).count()
        taxa = round((socios_ativos / total_socios * 100), 1) if total_socios > 0 else 0

        parceiros_qs = Parceiro.objects.prefetch_related('beneficios').all()[:6]
        parceiros_publicos = [
            {
                "id": p.id,
                "nome_empresa": p.nome_empresa,
                "ramo_atividade": p.ramo_atividade,
                "beneficios": [b.descricao for b in p.beneficios.all()[:3]],
            }
            for p in parceiros_qs
        ]

        return Response(
            {
                "socios_indicadores": {
                    "total": total_socios,
                    "ativos": socios_ativos,
                },
                "metricas_comunidade": {
                    "novos_socios_este_mes": novos_mes,
                    "taxa_adesao_ativa_percentual": taxa,
                },
                "total_beneficios": Beneficio.objects.count(),
                "sobre": _montar_sobre_associacao(),
                "parceiros": parceiros_publicos,
            },
            status=status.HTTP_200_OK,
        )


# Endpoint Customizado para o Dashboard de Apresentação
class DashboardAssociacaoView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, format=None):
        sobre_associacao = _montar_sobre_associacao()

        if is_admin_user(request.user):
            agora = timezone.now()
            total_socios = Socio.objects.count()
            socios_ativos = Socio.objects.filter(status='ATIVO').count()
            media_comunidade = {
                "novos_socios_este_mes": Socio.objects.filter(
                    data_cadastro__year=agora.year,
                    data_cadastro__month=agora.month,
                ).count(),
                "taxa_adesao_ativa_percentual": round((socios_ativos / total_socios * 100), 2) if total_socios > 0 else 0
            }
            dados_dashboard = {
                "socios_indicadores": {
                    "total": total_socios,
                    "ativos": socios_ativos,
                    "inativos": total_socios - socios_ativos
                },
                "sobre": sobre_associacao,
                "metricas_comunidade": media_comunidade
            }
            return Response(dados_dashboard, status=status.HTTP_200_OK)

        # Para sócios não-administradores: apenas seus próprios indicadores e dados institucionais
        socio = getattr(request.user, 'socio', None)
        if socio is not None:
            mensalidades_qs = Mensalidade.objects.filter(socio=socio)
            pagas = mensalidades_qs.filter(status_pagamento='PAGO').count()
            pendentes = mensalidades_qs.exclude(status_pagamento='PAGO').count()
            socio_status = socio.status
        else:
            pagas = 0
            pendentes = 0
            socio_status = None

        dados_dashboard = {
            "sobre": sobre_associacao,
            "meu_resumo": {
                "vinculado": socio is not None,
                "socio_status": socio_status,
                "mensalidades_pagas": pagas,
                "mensalidades_pendentes": pendentes,
                "total_beneficios": Beneficio.objects.count(),
                "status_solicitacao": getattr(request.user, 'status_solicitacao', 'PENDENTE'),
                "recusas_count": getattr(request.user, 'recusas_count', 0),
                "segundos_para_reenvio": getattr(request.user, 'segundos_para_reenvio', 0),
                "proxima_solicitacao_em": getattr(request.user, 'proxima_solicitacao_em', None),
            }
        }
        return Response(dados_dashboard, status=status.HTTP_200_OK)
