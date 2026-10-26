from django.db import models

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
    descricao = models.CharField(max_length=255)  # Ex: "50% de desconto em consultas"
    regras = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.descricao} - {self.parceiro.nome_empresa}"
