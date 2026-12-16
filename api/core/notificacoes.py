from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.db.models import Q
from .models import Configuracao

User = get_user_model()

CHAVE_EMAIL_ADMIN = "notificar_admin_novo_cadastro"
CHAVE_EMAIL_USUARIO = "notificar_usuario_cadastro"


def config_ativa(chave: str, padrao: bool = True) -> bool:
    """Lê uma configuração booleana ('true'/'false'/'1'/'0') com valor padrão."""
    val = Configuracao.objects.filter(chave=chave).values_list("valor", flat=True).first()
    if val is None:
        return padrao
    return str(val).strip().lower() in ("true", "1", "sim", "yes", "ativo")


def listar_emails_admins() -> list[str]:
    """Retorna e-mails válidos de todos os administradores ativos."""
    qs = User.objects.filter(
        is_active=True,
    ).filter(Q(perfil="ADMIN") | Q(is_staff=True) | Q(is_superuser=True))
    return [email for email in qs.values_list("email", flat=True) if email]


def enviar_emails_novo_cadastro(novo_usuario) -> None:
    """
    Dispara e-mail de confirmação para o novo usuário (conta em análise)
    e alerta imediato para os administradores, respeitando as configurações.
    """
    # 1. E-mail para o usuário que acabou de se cadastrar
    if novo_usuario.email and config_ativa(CHAVE_EMAIL_USUARIO, padrao=True):
        send_mail(
            subject="ACAM - Recebemos seu cadastro!",
            message=(
                f"Olá, {novo_usuario.nome_completo}!\n\n"
                "Seu cadastro na Associação Comunitária da Agrovila Massangano (ACAM) foi recebido com sucesso.\n"
                "Sua conta está em análise pela administração. Assim que for validada, você receberá a confirmação "
                f"e poderá acessar o painel em:\n{settings.FRONTEND_URL}/login\n\n"
                "Atenciosamente,\nEquipe ACAM"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[novo_usuario.email],
            fail_silently=True,
        )

    # 2. E-mail imediato para os administradores (se a opção estiver ativa)
    if config_ativa(CHAVE_EMAIL_ADMIN, padrao=True):
        admins = listar_emails_admins()
        if admins:
            send_mail(
                subject=f"ACAM - Nova solicitação de cadastro: {novo_usuario.nome_completo}",
                message=(
                    "Olá, Administrador(a)!\n\n"
                    "Uma nova conta acaba de ser criada e aguarda validação e vínculo com sócio:\n\n"
                    f"• Nome: {novo_usuario.nome_completo}\n"
                    f"• E-mail: {novo_usuario.email}\n"
                    f"• CPF: {novo_usuario.cpf or 'Não informado'}\n"
                    f"• Telefone: {novo_usuario.telefone or 'Não informado'}\n"
                    f"• Bairro: {novo_usuario.bairro or 'Não informado'} ({novo_usuario.cidade} - {novo_usuario.estado})\n\n"
                    f"Acesse o painel em Contas & Permissões para validar:\n{settings.FRONTEND_URL}/dashboard\n"
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=admins,
                fail_silently=True,
            )


def enviar_email_conta_aprovada(usuario) -> None:
    """Avisa o usuário quando o administrador valida/ativa sua conta."""
    if not usuario.email or not config_ativa(CHAVE_EMAIL_USUARIO, padrao=True):
        return
    send_mail(
        subject="ACAM - Sua conta foi aprovada!",
        message=(
            f"Olá, {usuario.nome_completo}!\n\n"
            "Sua conta na ACAM foi validada pela administração. "
            "Você já pode fazer login e acompanhar seus dados, mensalidades e benefícios:\n\n"
            f"{settings.FRONTEND_URL}/login\n\n"
            "Seja bem-vindo(a)!\nEquipe ACAM"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[usuario.email],
        fail_silently=True,
    )


def enviar_email_solicitacao_recusada(usuario) -> None:
    """Informa o usuário caso sua solicitação ou vínculo tenha sido recusado/removido."""
    if not usuario.email or not config_ativa(CHAVE_EMAIL_USUARIO, padrao=True):
        return
    send_mail(
        subject="ACAM - Atualização sobre sua solicitação de vínculo",
        message=(
            f"Olá, {usuario.nome_completo}.\n\n"
            "Sua solicitação ou vínculo de sócio na ACAM não está ativo no momento.\n"
            "Caso deseje solicitar uma nova análise, acesse sua conta no sistema:\n\n"
            f"{settings.FRONTEND_URL}/login\n\n"
            "Atenciosamente,\nEquipe ACAM"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[usuario.email],
        fail_silently=True,
    )


def enviar_email_reenvio_solicitacao(usuario) -> None:
    """Avisa os administradores quando um usuário reenvia uma solicitação de vínculo/acesso."""
    if not config_ativa(CHAVE_EMAIL_ADMIN, padrao=True):
        return
    admins = listar_emails_admins()
    if not admins:
        return
    send_mail(
        subject=f"ACAM - Nova solicitação de vínculo reenviada: {usuario.nome_completo}",
        message=(
            "Olá, Administrador(a)!\n\n"
            "Um usuário enviou uma nova solicitação de validação/vínculo com cadastro de sócio:\n\n"
            f"• Nome: {usuario.nome_completo}\n"
            f"• E-mail: {usuario.email}\n"
            f"• CPF: {usuario.cpf or 'Não informado'}\n\n"
            f"Acesse o painel em Contas & Permissões para avaliar:\n{settings.FRONTEND_URL}/dashboard\n"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=admins,
        fail_silently=True,
    )
