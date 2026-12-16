import random
import re
import unicodedata
from datetime import date

from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import Socio

User = get_user_model()


# ───────────────────────── Helpers ─────────────────────────

def validar_cpf(valor: str) -> str:
    """Valida os dígitos verificadores e retorna o CPF formatado (000.000.000-00)."""
    digitos = re.sub(r'\D', '', valor or '')
    if len(digitos) != 11 or digitos == digitos[0] * 11:
        raise serializers.ValidationError('CPF inválido.')
    for i in (9, 10):
        soma = sum(int(digitos[n]) * (i + 1 - n) for n in range(i))
        dv = (soma * 10 % 11) % 10
        if dv != int(digitos[i]):
            raise serializers.ValidationError('CPF inválido.')
    return f'{digitos[:3]}.{digitos[3:6]}.{digitos[6:9]}-{digitos[9:]}'


def validar_telefone(valor: str) -> str:
    """Valida e formata telefone brasileiro fixo ou celular: (00) 00000-0000."""
    digitos = re.sub(r'\D', '', valor or '')
    if len(digitos) in (12, 13) and digitos.startswith('55'):
        digitos = digitos[2:]
    if len(digitos) == 11:
        return f'({digitos[:2]}) {digitos[2:7]}-{digitos[7:]}'
    if len(digitos) == 10:
        return f'({digitos[:2]}) {digitos[2:6]}-{digitos[6:]}'
    raise serializers.ValidationError('Telefone inválido. Informe DDD + número (10 ou 11 dígitos).')


def separar_nome(nome_completo: str):
    """'Maria da Silva' -> ('Maria', 'da Silva'). Exige nome e sobrenome."""
    partes = (nome_completo or '').split()
    if len(partes) < 2:
        raise serializers.ValidationError('Informe o nome completo (nome e sobrenome).')
    return partes[0], ' '.join(partes[1:])


def gerar_username(primeiro_nome: str) -> str:
    """Gera um identificador único: primeiro nome (sem acentos) + sequência numérica. Ex: joao4821."""
    base = unicodedata.normalize('NFKD', primeiro_nome).encode('ascii', 'ignore').decode('ascii')
    base = re.sub(r'[^a-z0-9]', '', base.lower()) or 'socio'
    for _ in range(50):
        candidato = f'{base}{random.randint(1000, 9999)}'
        if not User.objects.filter(username=candidato).exists():
            return candidato
    return f'{base}{random.randint(100000, 999999)}'


class DadosPessoaisMixin:
    """Validações compartilhadas dos dados pessoais e de localização."""

    def validate_cpf(self, value):
        if not value:
            return None
        cpf = validar_cpf(value)
        qs = User.objects.filter(cpf=cpf)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('Este CPF já está cadastrado.')
        if self.instance is not None and self.instance.socio_id:
            if Socio.objects.filter(cpf=cpf).exclude(pk=self.instance.socio_id).exists():
                raise serializers.ValidationError('Este CPF já pertence a outro cadastro de sócio.')
        return cpf

    def validate_telefone(self, value):
        if not value:
            return ''
        return validar_telefone(value)

    def validate_data_nascimento(self, value):
        if value and (value > date.today() or value.year < 1900):
            raise serializers.ValidationError('Data de nascimento inválida.')
        return value

    def validate_cep(self, value):
        if not value:
            return ''
        digitos = re.sub(r'\D', '', value)
        if len(digitos) != 8:
            raise serializers.ValidationError('CEP inválido. Use o formato 00000-000.')
        return f'{digitos[:5]}-{digitos[5:]}'


CAMPOS_PESSOAIS = [
    'cpf', 'telefone', 'data_nascimento',
    'cep', 'estado', 'cidade', 'bairro', 'rua', 'numero', 'complemento',
]


# ───────────────────────── Login ─────────────────────────

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    username_field = 'email'

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['email'] = serializers.EmailField()
        self.fields.pop('username', None)

    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password')
        if email and password:
            try:
                user = User.objects.get(email__iexact=email)
            except User.DoesNotExist:
                raise AuthenticationFailed({'detail': 'E-mail ou senha incorretos.'})
            except User.MultipleObjectsReturned:
                user = User.objects.filter(email__iexact=email).first()

            if not user.is_active:
                if user.check_password(password):
                    if user.status_solicitacao == 'RECUSADO':
                        raise AuthenticationFailed({
                            'detail': 'Sua solicitação de vínculo não foi aprovada ou foi desvinculada pela administração.',
                            'code': 'account_rejected',
                            'recusas_count': str(user.recusas_count),
                            'segundos_para_reenvio': str(user.segundos_para_reenvio),
                            'proxima_solicitacao_em': (
                                user.proxima_solicitacao_em.isoformat()
                                if user.proxima_solicitacao_em
                                else ''
                            ),
                        })
                    if user.status_solicitacao == 'APROVADO':
                        raise AuthenticationFailed({
                            'detail': 'Sua conta está inativada pela administração. Entre em contato com a ACAM.',
                            'code': 'account_inactive',
                        })
                    raise AuthenticationFailed({
                        'detail': 'Sua conta está aguardando validação de um administrador. Você terá acesso assim que for aprovada.',
                        'code': 'account_pending_approval',
                    })
                raise AuthenticationFailed({'detail': 'E-mail ou senha incorretos.'})

            attrs['username'] = user.username
        return super().validate(attrs)


# ───────────────────────── Cadastro ─────────────────────────

class RegistroSerializer(DadosPessoaisMixin, serializers.ModelSerializer):
    nome_completo = serializers.CharField(max_length=300)
    password = serializers.CharField(write_only=True, min_length=6)
    password_confirm = serializers.CharField(write_only=True)

    cpf = serializers.CharField(max_length=14)
    telefone = serializers.CharField(max_length=20)
    data_nascimento = serializers.DateField()
    cep = serializers.CharField(max_length=9)
    bairro = serializers.CharField(max_length=100)
    rua = serializers.CharField(max_length=150)
    numero = serializers.CharField(max_length=10)
    complemento = serializers.CharField(max_length=100, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = [
            'id', 'nome_completo', 'email', 'password', 'password_confirm',
            'perfil', 'cargo_associacao', 'is_active', *CAMPOS_PESSOAIS,
        ]
        read_only_fields = ['id', 'perfil', 'cargo_associacao', 'is_active', 'estado', 'cidade']

    def validate_nome_completo(self, value):
        separar_nome(value)
        return value.strip()

    def validate(self, data):
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({'password_confirm': 'As senhas não coincidem.'})
        return data

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        primeiro, sobrenome = separar_nome(validated_data.pop('nome_completo'))
        validated_data.update(
            first_name=primeiro,
            last_name=sobrenome,
            username=gerar_username(primeiro),
            perfil='SOCIO',
            cargo_associacao='Sócio',
            is_active=False,  # em observação até um admin validar
            status_solicitacao='PENDENTE',
        )
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


# ───────────────────────── Perfil / Gestão ─────────────────────────

class UsuarioMeSerializer(serializers.ModelSerializer):
    nome_completo = serializers.ReadOnlyField()
    segundos_para_reenvio = serializers.ReadOnlyField()
    socio_nome = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'first_name', 'last_name', 'nome_completo', 'email',
            'perfil', 'cargo_associacao', 'socio_id', 'socio_nome', 'is_active', 'date_joined',
            'status_solicitacao', 'recusas_count', 'proxima_solicitacao_em',
            'segundos_para_reenvio', *CAMPOS_PESSOAIS,
        ]
        read_only_fields = fields

    def get_socio_nome(self, obj):
        return obj.socio.nome if obj.socio_id else None


class UsuarioAutoEdicaoSerializer(DadosPessoaisMixin, serializers.ModelSerializer):
    """Edição dos próprios dados pelo usuário logado (perfil/permissões não são editáveis)."""
    nome_completo = serializers.CharField(max_length=300)
    cpf = serializers.CharField(max_length=14)
    telefone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    data_nascimento = serializers.DateField()
    cep = serializers.CharField(max_length=9)
    bairro = serializers.CharField(max_length=100)
    rua = serializers.CharField(max_length=150)
    numero = serializers.CharField(max_length=10)
    complemento = serializers.CharField(max_length=100, required=False, allow_blank=True)
    cargo_associacao = serializers.CharField(max_length=120, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ['nome_completo', 'email', 'cargo_associacao', *CAMPOS_PESSOAIS]
        read_only_fields = ['estado', 'cidade']

    def validate_nome_completo(self, value):
        separar_nome(value)
        return value.strip()

    def update(self, instance, validated_data):
        nome = validated_data.pop('nome_completo', None)
        if nome:
            validated_data['first_name'], validated_data['last_name'] = separar_nome(nome)
        # Apenas administradores podem editar o próprio cargo/status institucional
        if instance.perfil != 'ADMIN':
            validated_data.pop('cargo_associacao', None)
        elif 'cargo_associacao' in validated_data:
            cargo_limpo = (validated_data.get('cargo_associacao') or '').strip()
            validated_data['cargo_associacao'] = cargo_limpo or 'Apenas Administrador'
        instance = super().update(instance, validated_data)
        instance.sincronizar_dados_socio()
        return instance


class AlterarSenhaSerializer(serializers.Serializer):
    senha_atual = serializers.CharField(write_only=True)
    nova_senha = serializers.CharField(write_only=True, min_length=6)
    nova_senha_confirm = serializers.CharField(write_only=True)

    def validate_senha_atual(self, value):
        if not self.context['request'].user.check_password(value):
            raise serializers.ValidationError('Senha atual incorreta.')
        return value

    def validate(self, data):
        if data['nova_senha'] != data['nova_senha_confirm']:
            raise serializers.ValidationError({'nova_senha_confirm': 'As senhas não coincidem.'})
        return data


class EsqueciSenhaSerializer(serializers.Serializer):
    email = serializers.EmailField()


class RedefinirSenhaSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    nova_senha = serializers.CharField(min_length=6)
    nova_senha_confirm = serializers.CharField()

    def validate(self, data):
        if data['nova_senha'] != data['nova_senha_confirm']:
            raise serializers.ValidationError({'nova_senha_confirm': 'As senhas não coincidem.'})
        return data


class UsuarioGerenciamentoSerializer(serializers.ModelSerializer):
    """
    Uso administrativo: o admin NÃO edita dados pessoais (isso é do próprio usuário).
    Pode validar/inativar (is_active), definir perfil e vincular (ou criar vínculo automático) com sócio.
    """
    nome_completo = serializers.ReadOnlyField()
    segundos_para_reenvio = serializers.ReadOnlyField()
    socio_nome = serializers.SerializerMethodField()

    criar_socio_automatico = serializers.BooleanField(write_only=True, required=False, default=False)
    cpf_socio = serializers.CharField(write_only=True, required=False, allow_blank=True, default='')
    telefone_socio = serializers.CharField(write_only=True, required=False, allow_blank=True, default='')

    class Meta:
        model = User
        fields = [
            'id', 'username', 'first_name', 'last_name', 'nome_completo', 'email',
            'perfil', 'cargo_associacao', 'is_active', 'is_staff', 'socio', 'socio_nome', 'date_joined',
            'status_solicitacao', 'recusas_count', 'proxima_solicitacao_em',
            'segundos_para_reenvio',
            'criar_socio_automatico', 'cpf_socio', 'telefone_socio',
            *CAMPOS_PESSOAIS,
        ]
        read_only_fields = [
            'id', 'date_joined', 'username', 'first_name', 'last_name', 'email', 'is_staff',
            'status_solicitacao', 'recusas_count', 'proxima_solicitacao_em',
            *CAMPOS_PESSOAIS,
        ]

    def get_socio_nome(self, obj):
        return obj.socio.nome if obj.socio_id else None

    def validate_cargo_associacao(self, value):
        return (value or '').strip()

    def validate_socio(self, socio_obj):
        if socio_obj is not None:
            try:
                dono = socio_obj.usuario
            except User.DoesNotExist:
                dono = None
            if dono is not None and (self.instance is None or dono.pk != self.instance.pk):
                raise serializers.ValidationError(
                    f'Este cadastro de sócio já está vinculado à conta de {dono.nome_completo}.'
                )
        return socio_obj

    def validate(self, attrs):
        if attrs.get('criar_socio_automatico') and self.instance is not None:
            cpf_bruto = (attrs.get('cpf_socio') or self.instance.cpf or '').strip()
            if not cpf_bruto:
                raise serializers.ValidationError({
                    'cpf_socio': 'Esta conta ainda não possui CPF cadastrado. Informe o CPF para criar o sócio automaticamente.'
                })
            cpf_formatado = validar_cpf(cpf_bruto)
            existente = Socio.objects.filter(cpf=cpf_formatado).first()
            if existente is not None:
                try:
                    dono = existente.usuario
                except User.DoesNotExist:
                    dono = None
                if dono is not None and dono.pk != self.instance.pk:
                    raise serializers.ValidationError({
                        'cpf_socio': f'Já existe um sócio com este CPF vinculado a {dono.nome_completo}.'
                    })
            attrs['_cpf_socio_formatado'] = cpf_formatado

            tel_extra = (attrs.get('telefone_socio') or '').strip()
            if tel_extra:
                attrs['telefone_socio'] = validar_telefone(tel_extra)
        return attrs

    def update(self, instance, validated_data):
        criar_auto = validated_data.pop('criar_socio_automatico', False)
        validated_data.pop('cpf_socio', None)
        telefone_socio = (validated_data.pop('telefone_socio', '') or '').strip()
        cpf_fmt = validated_data.pop('_cpf_socio_formatado', None)

        tinha_socio = instance.socio_id is not None

        if criar_auto and cpf_fmt:
            # Se a conta legada não tinha CPF ou telefone, preenche na conta também
            if not instance.cpf and not User.objects.filter(cpf=cpf_fmt).exclude(pk=instance.pk).exists():
                instance.cpf = cpf_fmt
                validated_data['cpf'] = cpf_fmt
            if not instance.telefone and telefone_socio:
                instance.telefone = telefone_socio
                validated_data['telefone'] = telefone_socio

            dados_socio = instance.dados_para_socio(telefone_fallback=telefone_socio)
            socio_obj, created = Socio.objects.get_or_create(
                cpf=cpf_fmt,
                defaults={
                    **dados_socio,
                    'status': 'ATIVO',
                },
            )
            if not created:
                # Redireciona/atualiza todos os dados da conta para a ficha de sócio existente
                for campo, valor in dados_socio.items():
                    if campo == 'telefone' and valor == 'Não informado' and socio_obj.telefone:
                        continue
                    setattr(socio_obj, campo, valor)
                socio_obj.save()
            validated_data['socio'] = socio_obj

        perfil = validated_data.get('perfil', instance.perfil)
        validated_data['is_staff'] = perfil == 'ADMIN'

        novo_socio = validated_data.get('socio', instance.socio)

        # Ajusta cargo_associacao padrão caso não tenha sido informado ou esteja vazio
        if 'cargo_associacao' in validated_data and not validated_data['cargo_associacao']:
            validated_data['cargo_associacao'] = (
                'Apenas Administrador' if (perfil == 'ADMIN' and novo_socio is None) else 'Sócio'
            )
        elif 'cargo_associacao' not in validated_data:
            if perfil == 'ADMIN' and instance.perfil != 'ADMIN' and instance.cargo_associacao == 'Sócio' and novo_socio is None:
                validated_data['cargo_associacao'] = 'Apenas Administrador'
            elif perfil == 'SOCIO' and instance.cargo_associacao == 'Apenas Administrador':
                validated_data['cargo_associacao'] = 'Sócio'

        # Se vinculou manualmente a um sócio existente, redireciona dados da conta para o sócio
        if not criar_auto and novo_socio is not None and novo_socio.pk != instance.socio_id:
            dados_conta = instance.dados_para_socio(telefone_fallback=novo_socio.telefone)
            for campo, valor in dados_conta.items():
                if valor not in ('', None, 'Não informado'):
                    setattr(novo_socio, campo, valor)
            if instance.cpf and not Socio.objects.filter(cpf=instance.cpf).exclude(pk=novo_socio.pk).exists():
                novo_socio.cpf = instance.cpf
            novo_socio.save()

        if perfil == 'ADMIN' or novo_socio is not None:
            validated_data['status_solicitacao'] = 'APROVADO'
            validated_data['recusas_count'] = 0
            validated_data['proxima_solicitacao_em'] = None
        elif tinha_socio and 'socio' in validated_data and validated_data['socio'] is None:
            # Admin desvinculou o sócio pelo formulário -> marca como recusado/desvinculado para sair das pendências
            instance = super().update(instance, validated_data)
            instance.aplicar_recusa_ou_desvinculo()
            return instance

        return super().update(instance, validated_data)
