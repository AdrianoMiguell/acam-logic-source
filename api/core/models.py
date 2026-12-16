from datetime import timedelta
from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone

class Socio(models.Model):
    STATUS_CHOICES = [
        ('ATIVO', 'Ativo'),
        ('INATIVO', 'Inativo'),
    ]
    nome = models.CharField(max_length=150)
    cpf = models.CharField(max_length=14, unique=True)
    email = models.EmailField(blank=True, null=True)
    telefone = models.CharField(max_length=20)
    data_nascimento = models.DateField(blank=True, null=True)
    cep = models.CharField(max_length=9, blank=True, default='')
    estado = models.CharField(max_length=2, blank=True, default='PE')
    cidade = models.CharField(max_length=100, blank=True, default='Petrolina')
    bairro = models.CharField(max_length=100, blank=True, default='')
    rua = models.CharField(max_length=150, blank=True, default='')
    numero = models.CharField(max_length=10, blank=True, default='')
    complemento = models.CharField(max_length=100, blank=True, default='')
    data_cadastro = models.DateField(auto_now_add=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='ATIVO')

    def __str__(self):
        return self.nome

class Parceiro(models.Model):
    nome_empresa = models.CharField(max_length=150)
    ramo_atividade = models.CharField(max_length=100, default='Atendimento Médico')
    telefone = models.CharField(max_length=15)

    def __str__(self):
        return self.nome_empresa

class Beneficio(models.Model):
    parceiro = models.ForeignKey(Parceiro, on_delete=models.CASCADE, related_name='beneficios')
    descricao = models.CharField(max_length=255)
    regras = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.descricao} - {self.parceiro.nome_empresa}"


# CÓDIGO NOVO 
class Mensalidade(models.Model):
    STATUS_PAGAMENTO_CHOICES = [
        ('PENDENTE', 'Pendente'),
        ('PAGO', 'Pago'),
        ('ATRASADO', 'Atrasado'),
    ]

    socio = models.ForeignKey(Socio, on_delete=models.CASCADE, related_name='mensalidades')
    mes_referencia = models.DateField(help_text="Primeiro dia do mês (ex: 2026-05-01)")
    valor = models.DecimalField(max_digits=8, decimal_places=2, default=20.00)
    status_pagamento = models.CharField(max_length=10, choices=STATUS_PAGAMENTO_CHOICES, default='PENDENTE')
    data_pagamento = models.DateField(blank=True, null=True)

    class Meta:
        ordering = ['-mes_referencia']
        unique_together = ('socio', 'mes_referencia')

    def __str__(self):
        return f"{self.socio.nome} - {self.mes_referencia.strftime('%m/%Y')} ({self.status_pagamento})"


class UsuarioCustom(AbstractUser):
    first_name = models.CharField('Primeiro nome', max_length=150, blank=True)
    last_name = models.CharField('Sobrenome', max_length=150, blank=True)

    email = models.EmailField('E-mail', unique=True)
    # Gerado automaticamente (ex: joao4821). O nome real fica em first_name/last_name.
    username = models.CharField('Identificador de usuário', max_length=150)

    # Dados pessoais
    cpf = models.CharField('CPF', max_length=14, unique=True, null=True, blank=True)
    telefone = models.CharField('Telefone / WhatsApp', max_length=20, blank=True, default='')
    data_nascimento = models.DateField('Data de nascimento', null=True, blank=True)

    # Localização (sistema de bairro: Petrolina - PE por padrão)
    cep = models.CharField('CEP', max_length=9, blank=True, default='')
    estado = models.CharField('Estado', max_length=2, default='PE')
    cidade = models.CharField('Cidade', max_length=100, default='Petrolina')
    bairro = models.CharField('Bairro', max_length=100, blank=True, default='')
    rua = models.CharField('Rua', max_length=150, blank=True, default='')
    numero = models.CharField('Número', max_length=10, blank=True, default='')
    complemento = models.CharField('Complemento', max_length=100, blank=True, default='')

    @property
    def nome_completo(self):
        return f"{self.first_name} {self.last_name}".strip() or self.username

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']
    
    PERFIL_CHOICES = [
        ('ADMIN', 'Administrador'),
        ('SOCIO', 'Sócio'),
    ]
    STATUS_SOLICITACAO_CHOICES = [
        ('PENDENTE', 'Pendente'),
        ('APROVADO', 'Aprovado'),
        ('RECUSADO', 'Recusado / Desvinculado'),
    ]
    CARGOS_PADRAO_ASSOCIACAO = [
        'Sócio',
        'Apenas Administrador',
        'Diretor(a)',
        'Vice-Diretor(a)',
        'Presidente',
        'Vice-Presidente',
        'Secretário(a)',
        'Tesoureiro(a)',
        'Conselheiro(a)',
        'Coordenador(a)',
    ]
    perfil = models.CharField(max_length=10, choices=PERFIL_CHOICES, default='SOCIO')
    cargo_associacao = models.CharField(
        'Status / Função na associação',
        max_length=120,
        blank=True,
        default='Sócio',
        help_text='Papel na associação (ex: Sócio, Apenas Administrador, Diretor(a), Responsável por...)',
    )
    socio = models.OneToOneField(
        Socio,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='usuario',
        help_text='Vínculo opcional com o sócio correspondente'
    )
    status_solicitacao = models.CharField(
        max_length=15,
        choices=STATUS_SOLICITACAO_CHOICES,
        default='PENDENTE',
    )
    recusas_count = models.PositiveIntegerField(default=0)
    ultima_recusa_em = models.DateTimeField(null=True, blank=True)
    proxima_solicitacao_em = models.DateTimeField(null=True, blank=True)

    @staticmethod
    def calcular_espera_reenvio(recusas: int) -> timedelta:
        """
        Espera progressiva após recusas/desvinculações:
        1ª vez: imediato (0s) | 2ª: 5 min | 3ª: 15 min | 4ª: 1h | 5ª: 6h | 6ª+: 24h
        """
        tabela = {
            1: timedelta(seconds=0),
            2: timedelta(minutes=5),
            3: timedelta(minutes=15),
            4: timedelta(hours=1),
            5: timedelta(hours=6),
        }
        if recusas <= 0:
            return timedelta(seconds=0)
        return tabela.get(recusas, timedelta(hours=24))

    @property
    def segundos_para_reenvio(self) -> int:
        if not self.proxima_solicitacao_em:
            return 0
        restante = int((self.proxima_solicitacao_em - timezone.now()).total_seconds())
        return max(0, restante)

    def aplicar_recusa_ou_desvinculo(self) -> None:
        agora = timezone.now()
        self.socio = None
        self.status_solicitacao = 'RECUSADO'
        self.recusas_count = (self.recusas_count or 0) + 1
        self.ultima_recusa_em = agora
        espera = self.calcular_espera_reenvio(self.recusas_count)
        self.proxima_solicitacao_em = agora + espera if espera.total_seconds() > 0 else None
        self.save(update_fields=[
            'socio', 'status_solicitacao', 'recusas_count',
            'ultima_recusa_em', 'proxima_solicitacao_em',
        ])

    def dados_para_socio(self, telefone_fallback: str = '') -> dict:
        """Retorna todos os dados cadastrais da conta prontos para criar ou sincronizar o Sócio."""
        return {
            'nome': self.nome_completo,
            'email': self.email,
            'telefone': (self.telefone or telefone_fallback or 'Não informado').strip(),
            'data_nascimento': self.data_nascimento,
            'cep': self.cep or '',
            'estado': self.estado or 'PE',
            'cidade': self.cidade or 'Petrolina',
            'bairro': self.bairro or '',
            'rua': self.rua or '',
            'numero': self.numero or '',
            'complemento': self.complemento or '',
        }

    def sincronizar_dados_socio(self) -> None:
        """Redireciona e mantém sincronizados os dados da conta no registro de Sócio vinculado."""
        if not self.socio_id:
            return
        socio_obj = self.socio
        dados = self.dados_para_socio(telefone_fallback=socio_obj.telefone)
        for campo, valor in dados.items():
            setattr(socio_obj, campo, valor)
        if self.cpf:
            socio_obj.cpf = self.cpf
        socio_obj.save()
    
    def __str__(self):
        return f"{self.username} ({self.email})"


class Configuracao(models.Model):
    chave = models.CharField(max_length=100, unique=True, db_index=True, help_text="Chave identificadora da configuração (ex: tema)")
    nome = models.CharField(max_length=150, blank=True, default="", help_text="Nome legível ou rótulo")
    valor = models.TextField(blank=True, default="", help_text="Valor da configuração")
    descricao = models.TextField(blank=True, default="", help_text="Descrição de uso da configuração")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Configuração"
        verbose_name_plural = "Configurações"
        ordering = ['chave']

    def save(self, *args, **kwargs):
        if not self.nome:
            self.nome = self.chave
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.chave}: {self.valor}"

