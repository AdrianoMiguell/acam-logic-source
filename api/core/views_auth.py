from rest_framework import generics, permissions, viewsets, status
from rest_framework.decorators import action
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers_auth import (
    RegistroSerializer,
    UsuarioMeSerializer,
    UsuarioAutoEdicaoSerializer,
    UsuarioGerenciamentoSerializer,
    CustomTokenObtainPairSerializer,
    AlterarSenhaSerializer,
    EsqueciSenhaSerializer,
    RedefinirSenhaSerializer,
)
from .permissions import IsAdminUserCustom
from .notificacoes import (
    enviar_emails_novo_cadastro,
    enviar_email_conta_aprovada,
    enviar_email_solicitacao_recusada,
    enviar_email_reenvio_solicitacao,
)

User = get_user_model()

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class RegistroView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegistroSerializer
    permission_classes = [permissions.AllowAny]

    def perform_create(self, serializer):
        user = serializer.save()
        enviar_emails_novo_cadastro(user)


class MeView(APIView):
    """GET: dados do usuário logado. PATCH/PUT: o próprio usuário edita seus dados."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UsuarioMeSerializer(request.user).data)

    def patch(self, request):
        serializer = UsuarioAutoEdicaoSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UsuarioMeSerializer(request.user).data)

    put = patch


class AlterarSenhaView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = AlterarSenhaSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['nova_senha'])
        request.user.save(update_fields=['password'])
        return Response({'detail': 'Senha alterada com sucesso.'})


class RecuperacaoSenhaThrottle(AnonRateThrottle):
    rate = '10/hour'


class EsqueciSenhaView(APIView):
    """Envia por e-mail um link de redefinição. Resposta sempre genérica (não revela se o e-mail existe)."""
    permission_classes = [permissions.AllowAny]
    throttle_classes = [RecuperacaoSenhaThrottle]

    def post(self, request):
        serializer = EsqueciSenhaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            link = f"{settings.FRONTEND_URL}/redefinir-senha?uid={uid}&token={token}"
            send_mail(
                subject='ACAM - Redefinição de senha',
                message=(
                    f"Olá, {user.nome_completo}!\n\n"
                    "Recebemos um pedido para redefinir a senha da sua conta na ACAM.\n"
                    f"Acesse o link abaixo (válido por 2 horas):\n\n{link}\n\n"
                    "Se você não fez esse pedido, ignore este e-mail."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )
        return Response({'detail': 'Se o e-mail estiver cadastrado, enviaremos um link para redefinir a senha.'})


class RedefinirSenhaView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [RecuperacaoSenhaThrottle]

    def post(self, request):
        serializer = RedefinirSenhaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        dados = serializer.validated_data
        try:
            user = User.objects.get(pk=urlsafe_base64_decode(dados['uid']).decode(), is_active=True)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            user = None
        if user is None or not default_token_generator.check_token(user, dados['token']):
            return Response(
                {'detail': 'Link inválido ou expirado. Solicite uma nova redefinição.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.set_password(dados['nova_senha'])
        user.save(update_fields=['password'])
        return Response({'detail': 'Senha redefinida com sucesso. Você já pode entrar.'})


def _formatar_tempo_espera(segundos: int) -> str:
    if segundos < 60:
        return f"{segundos}s"
    minutos, segs = divmod(segundos, 60)
    if minutos < 60:
        return f"{minutos}min {segs}s" if segs else f"{minutos}min"
    horas, mins = divmod(minutos, 60)
    return f"{horas}h {mins}min" if mins else f"{horas}h"


class UsuarioViewSet(viewsets.ModelViewSet):
    """
    Gestão administrativa de contas: listar, validar/inativar (is_active), definir perfil,
    vincular ao sócio e recusar/desvincular solicitações (exclusão permanente bloqueada por segurança).
    """
    queryset = User.objects.all().order_by('-id')
    serializer_class = UsuarioGerenciamentoSerializer
    permission_classes = [IsAdminUserCustom]
    http_method_names = ['get', 'patch', 'post', 'head', 'options']

    def create(self, request, *args, **kwargs):
        return Response(
            {"detail": "Criação direta não permitida por este endpoint."},
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )

    def perform_update(self, serializer):
        estava_inativo = not serializer.instance.is_active
        user = serializer.save()
        if estava_inativo and user.is_active:
            enviar_email_conta_aprovada(user)

    @action(detail=True, methods=['post'], url_path='vincular-automatico')
    def vincular_automatico(self, request, pk=None):
        """
        Cria automaticamente o registro de Sócio a partir de todos os dados cadastrados na conta,
        vincula à conta e valida/ativa o acesso em 1 clique.
        """
        instance = self.get_object()
        estava_inativo = not instance.is_active
        payload = {
            'is_active': True,
            'criar_socio_automatico': True,
        }
        if 'cargo_associacao' in request.data:
            payload['cargo_associacao'] = request.data.get('cargo_associacao')
        if 'cpf_socio' in request.data:
            payload['cpf_socio'] = request.data.get('cpf_socio')
        if 'telefone_socio' in request.data:
            payload['telefone_socio'] = request.data.get('telefone_socio')

        serializer = self.get_serializer(instance, data=payload, partial=True)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        if estava_inativo and user.is_active:
            enviar_email_conta_aprovada(user)
        return Response(self.get_serializer(user).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='recusar')
    def recusar(self, request, pk=None):
        """
        Remove a conta da fila de solicitações pendentes (ou desvincula o sócio atual),
        marcando como RECUSADO e aplicando cooldown progressivo para reenvio.
        """
        instance = self.get_object()
        if instance.id == request.user.id:
            return Response(
                {"detail": "Você não pode recusar/desvincular sua própria conta de administrador."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if instance.perfil == 'ADMIN':
            return Response(
                {"detail": "Altere o perfil para Sócio antes de recusar ou desvincular esta conta."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        instance.aplicar_recusa_ou_desvinculo()
        enviar_email_solicitacao_recusada(instance)
        return Response(self.get_serializer(instance).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='pendencias')
    def pendencias(self, request):
        """Resumo de contas com solicitação PENDENTE (aguardando ativação ou aguardando vínculo)."""
        aguardando_qs = User.objects.filter(
            is_active=False,
            status_solicitacao='PENDENTE',
        ).order_by('-date_joined')
        sem_vinculo_qs = User.objects.filter(
            is_active=True,
            perfil='SOCIO',
            socio__isnull=True,
            status_solicitacao='PENDENTE',
        ).order_by('-date_joined')
        return Response({
            'aguardando_validacao_count': aguardando_qs.count(),
            'sem_vinculo_socio_count': sem_vinculo_qs.count(),
            'total_pendencias': aguardando_qs.count() + sem_vinculo_qs.count(),
            'recentes_aguardando': [
                {
                    'id': u.id,
                    'nome_completo': u.nome_completo,
                    'email': u.email,
                    'cpf': u.cpf,
                    'telefone': u.telefone,
                    'bairro': u.bairro,
                    'cargo_associacao': u.cargo_associacao,
                    'date_joined': u.date_joined,
                }
                for u in aguardando_qs[:5]
            ],
            'recentes_sem_vinculo': [
                {
                    'id': u.id,
                    'nome_completo': u.nome_completo,
                    'email': u.email,
                    'cpf': u.cpf,
                    'telefone': u.telefone,
                    'cargo_associacao': u.cargo_associacao,
                }
                for u in sem_vinculo_qs[:5]
            ],
        })


class SolicitarVinculoView(APIView):
    """Permite ao sócio autenticado (desvinculado/recusado) reenviar solicitação respeitando o tempo de espera."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        user.refresh_from_db()
        if user.perfil == 'ADMIN' or user.socio_id is not None:
            return Response(
                {'detail': 'Sua conta já possui acesso ou vínculo ativo.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if user.status_solicitacao == 'PENDENTE':
            return Response(UsuarioMeSerializer(user).data, status=status.HTTP_200_OK)

        restante = user.segundos_para_reenvio
        if restante > 0:
            return Response(
                {
                    'detail': f'Aguarde {_formatar_tempo_espera(restante)} antes de reenviar uma nova solicitação.',
                    'segundos_para_reenvio': restante,
                    'proxima_solicitacao_em': user.proxima_solicitacao_em,
                    'recusas_count': user.recusas_count,
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        user.status_solicitacao = 'PENDENTE'
        user.proxima_solicitacao_em = None
        user.save(update_fields=['status_solicitacao', 'proxima_solicitacao_em'])
        enviar_email_reenvio_solicitacao(user)
        return Response(UsuarioMeSerializer(user).data, status=status.HTTP_200_OK)


class ReenviarSolicitacaoPublicaView(APIView):
    """Permite reenviar solicitação a partir da tela de Login caso a conta ainda esteja inativa e recusada."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip()
        password = request.data.get('password') or ''
        if not email or not password:
            return Response(
                {'detail': 'Informe seu e-mail e senha para reenviar a solicitação.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = User.objects.filter(email__iexact=email).first()
        if not user or not user.check_password(password):
            return Response(
                {'detail': 'E-mail ou senha incorretos.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        if user.status_solicitacao == 'PENDENTE':
            return Response(
                {'detail': 'Sua solicitação já está em análise pela administração.'},
                status=status.HTTP_200_OK,
            )
        restante = user.segundos_para_reenvio
        if restante > 0:
            return Response(
                {
                    'detail': f'Aguarde {_formatar_tempo_espera(restante)} antes de reenviar uma nova solicitação.',
                    'segundos_para_reenvio': restante,
                    'proxima_solicitacao_em': user.proxima_solicitacao_em,
                    'recusas_count': user.recusas_count,
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        user.status_solicitacao = 'PENDENTE'
        user.proxima_solicitacao_em = None
        user.save(update_fields=['status_solicitacao', 'proxima_solicitacao_em'])
        enviar_email_reenvio_solicitacao(user)
        return Response(
            {'detail': 'Solicitação reenviada com sucesso! Aguarde a validação de um administrador.'},
            status=status.HTTP_200_OK,
        )


class TestarEmailView(APIView):
    """Permite ao administrador disparar um e-mail de teste para validar a configuração."""
    permission_classes = [IsAdminUserCustom]

    def post(self, request):
        destino = (request.data.get('email') or request.user.email or '').strip()
        if not destino:
            return Response(
                {'detail': 'Informe um e-mail de destino.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            enviados = send_mail(
                subject='ACAM - Teste de envio de e-mail',
                message=(
                    f"Olá, {request.user.nome_completo}!\n\n"
                    "Este é um e-mail de teste disparado pelo Painel de Configurações da ACAM.\n"
                    f"Backend ativo: {settings.EMAIL_BACKEND}\n\n"
                    "Se você recebeu esta mensagem (ou a visualizou no console em ambiente de desenvolvimento), "
                    "o disparo de notificações está funcionando corretamente!"
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[destino],
                fail_silently=False,
            )
        except Exception as exc:
            return Response(
                {'detail': f'Falha ao enviar e-mail: {exc}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        modo_console = 'console' in settings.EMAIL_BACKEND.lower()
        return Response({
            'enviados': enviados,
            'destino': destino,
            'backend': settings.EMAIL_BACKEND,
            'modo_console': modo_console,
            'detail': (
                f"E-mail de teste processado para {destino} (modo console: exibido no terminal do servidor Django)."
                if modo_console
                else f"E-mail de teste enviado com sucesso para {destino}!"
            ),
        })
