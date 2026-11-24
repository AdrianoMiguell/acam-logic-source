from django.db import models
from django.contrib.auth.models import AbstractUser

class Socio(models.Model):
    STATUS_CHOICES = [
        ('ATIVO', 'Ativo'),
        ('INATIVO', 'Inativo'),
    ]
    nome = models.CharField(max_length=150)
    cpf = models.CharField(max_length=14, unique=True)
    email = models.EmailField(blank=True, null=True)
    telefone = models.CharField(max_length=15)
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
    first_name = None
    last_name = None
    
    email = models.EmailField('E-mail', unique=True)
    username = models.CharField('Nome completo', max_length=150)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']
    
    PERFIL_CHOICES = [
        ('ADMIN', 'Administrador'),
        ('SOCIO', 'Sócio'),
    ]
    perfil = models.CharField(max_length=10, choices=PERFIL_CHOICES, default='SOCIO')
    socio = models.OneToOneField(
        Socio,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='usuario',
        help_text='Vínculo opcional com o sócio correspondente'
    )
    
    def __str__(self):
        return f"{self.username} ({self.email})"


class Configuracao(models.Model):
    chave = models.CharField(max_length=100, unique=True, db_index=True, help_text="Chave identificadora da configuração (ex: tema)")
    nome = models.CharField(max_length=150, blank=True, default="", help_text="Nome legível ou rótulo")
    valor = models.TextField(help_text="Valor da configuração")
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

