"""
Management Command: seed
========================

Uso:
    python manage.py seed                  # Cria apenas os dados essenciais (admin + sócio teste)
    python manage.py seed --mode=dev       # Cria dados de desenvolvimento (sócios, parceiros, benefícios)
    python manage.py seed --flush          # Apaga TUDO antes de popular (cuidado!)
    python manage.py seed --mode=dev --flush
"""

from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
from core.models import Socio, Parceiro, Beneficio, Mensalidade, Configuracao
from datetime import date

User = get_user_model()


# ──────────────────────────────────────────────
#  Dados de seed
# ──────────────────────────────────────────────

CONFIGURACOES_BASE = [
    {
        "chave": "tema",
        "nome": "Tema do Sistema",
        "valor": "padrao",
        "descricao": "Tema visual ativo da aplicação (opções disponíveis: padrao, verde-esmeralda, vinho-elegante)",
    },
    {
        "chave": "nome_institucional",
        "nome": "Nome Institucional",
        "valor": "Associação Comunitária da Agrovila Massangano",
        "descricao": "Identificação oficial da associação comunitária",
    },
    {
        "chave": "notificar_admin_novo_cadastro",
        "nome": "Notificar Admins por E-mail em Novos Cadastros",
        "valor": "true",
        "descricao": "Envia um e-mail automático para os administradores sempre que uma nova conta se cadastra e aguarda validação/vínculo.",
    },
    {
        "chave": "notificar_usuario_cadastro",
        "nome": "Notificar Usuário por E-mail (Cadastro e Validação)",
        "valor": "true",
        "descricao": "Envia e-mail ao usuário confirmando o recebimento do cadastro e avisando quando a conta é aprovada.",
    },
    {
        "chave": "contato_email",
        "nome": "E-mail de Contato (Home)",
        "valor": "",
        "descricao": "E-mail institucional exibido na seção de contato da página inicial.",
    },
    {
        "chave": "contato_telefone",
        "nome": "Telefone / WhatsApp de Contato (Home)",
        "valor": "",
        "descricao": "Telefone ou WhatsApp institucional exibido na página inicial.",
    },
    {
        "chave": "contato_endereco",
        "nome": "Endereço de Contato (Home)",
        "valor": "",
        "descricao": "Endereço físico da associação exibido na página inicial.",
    },
]

USUARIOS = [
    {
        "username": "admin",
        "first_name": "Administrador",
        "last_name": "ACAM",
        "email": "admin@acam.org",
        "password": "admin123",
        "perfil": "ADMIN",
        "cargo_associacao": "Apenas Administrador",
        "is_staff": True,
        "is_superuser": True,
    },
    {
        "username": "socio.teste",
        "first_name": "Sócio",
        "last_name": "de Teste",
        "email": "socio@acam.org",
        "password": "socio123",
        "cpf": "529.982.247-25",
        "telefone": "(87) 99999-0000",
        "perfil": "SOCIO",
        "cargo_associacao": "Sócio",
        "is_staff": False,
        "is_superuser": False,
    },
]

SOCIOS_DEV = [
    {"nome": "João da Silva",      "cpf": "111.111.111-11", "email": "joao@email.com",   "telefone": "(87) 99101-0001", "status": "ATIVO"},
    {"nome": "Maria Oliveira",     "cpf": "222.222.222-22", "email": "maria@email.com",  "telefone": "(87) 99101-0002", "status": "ATIVO"},
    {"nome": "Pedro Souza",        "cpf": "333.333.333-33", "email": "pedro@email.com",  "telefone": "(87) 99101-0003", "status": "ATIVO"},
    {"nome": "Ana Costa",          "cpf": "444.444.444-44", "email": "ana@email.com",    "telefone": "(87) 99101-0004", "status": "INATIVO"},
    {"nome": "Carlos Ferreira",    "cpf": "555.555.555-55", "email": "carlos@email.com", "telefone": "(87) 99101-0005", "status": "ATIVO"},
]

PARCEIROS_DEV = [
    {
        "nome_empresa": "Clínica Saúde Massangano",
        "ramo_atividade": "Atendimento Médico",
        "telefone": "(87) 3861-0001",
        "beneficios": [
            {"descricao": "20% de desconto em consultas", "regras": "Apresentar carteirinha de sócio."},
            {"descricao": "10% em exames laboratoriais", "regras": "Válido de segunda a sexta."},
        ],
    },
    {
        "nome_empresa": "Farmácia Popular Massangano",
        "ramo_atividade": "Farmácia",
        "telefone": "(87) 3861-0002",
        "beneficios": [
            {"descricao": "15% de desconto em medicamentos genéricos", "regras": "Exceto controlados."},
        ],
    },
    {
        "nome_empresa": "Ótica Visão Clara",
        "ramo_atividade": "Ótica",
        "telefone": "(87) 3861-0003",
        "beneficios": [
            {"descricao": "Armação grátis na compra de lentes", "regras": "Armações até R$ 80,00. Sujeito a estoque."},
        ],
    },
]


# ──────────────────────────────────────────────
#  Comando
# ──────────────────────────────────────────────

class Command(BaseCommand):
    help = "Popula o banco com dados iniciais (equivalente ao Seeder do Laravel)"

    def add_arguments(self, parser):
        parser.add_argument(
            "--mode",
            default="base",
            choices=["base", "dev"],
            help="'base' cria só usuários essenciais. 'dev' cria também sócios, parceiros e benefícios de exemplo.",
        )
        parser.add_argument(
            "--flush",
            action="store_true",
            help="Apaga TODOS os dados antes de popular. Use com cuidado!",
        )

    def handle(self, *args, **options):
        mode = options["mode"]
        flush = options["flush"]

        self.stdout.write(self.style.WARNING("\n🌱 Iniciando seed do banco de dados ACAM...\n"))

        if flush:
            self._flush()

        with transaction.atomic():
            self._seed_configuracoes()
            self._seed_usuarios()
            if mode == "dev":
                socios = self._seed_socios()
                self._seed_parceiros()
                self._seed_mensalidades(socios)

        self.stdout.write(self.style.SUCCESS("\n✅ Seed concluído com sucesso!\n"))
        self._print_credentials()

    # ── Flush ──────────────────────────────────

    def _flush(self):
        self.stdout.write(self.style.ERROR("  ⚠️  Limpando banco de dados..."))
        Configuracao.objects.all().delete()
        Mensalidade.objects.all().delete()
        Beneficio.objects.all().delete()
        Parceiro.objects.all().delete()
        Socio.objects.all().delete()
        User.objects.filter(is_superuser=False).exclude(username="admin").delete()
        self.stdout.write(self.style.ERROR("  🗑️  Dados apagados.\n"))

    # ── Configurações ──────────────────────────

    def _seed_configuracoes(self):
        self.stdout.write("  ⚙️  Criando configurações do sistema...")
        for dados in CONFIGURACOES_BASE:
            chave = dados["chave"]
            config, created = Configuracao.objects.get_or_create(
                chave=chave,
                defaults=dados,
            )
            status = "criada ✓" if created else "já existe — mantendo valor atual"
            self.stdout.write(f"     • {chave} = '{config.valor}' ({status})")

    # ── Usuários ───────────────────────────────

    def _seed_usuarios(self):
        self.stdout.write("  👤 Criando usuários...")
        for dados in USUARIOS:
            username = dados["username"]
            if User.objects.filter(username=username).exists():
                self.stdout.write(f"     • {username} já existe — pulando.")
                continue

            user = User.objects.create_user(
                username=username,
                email=dados["email"],
                first_name=dados.get("first_name", ""),
                last_name=dados.get("last_name", ""),
                password=dados["password"],
                cpf=dados.get("cpf"),
                telefone=dados.get("telefone", ""),
                perfil=dados["perfil"],
                cargo_associacao=dados.get(
                    "cargo_associacao",
                    "Apenas Administrador" if dados["perfil"] == "ADMIN" else "Sócio",
                ),
                status_solicitacao="APROVADO" if dados["perfil"] == "ADMIN" else "PENDENTE",
                is_staff=dados["is_staff"],
                is_superuser=dados["is_superuser"],
            )
            self.stdout.write(f"     • {user.username} ({user.perfil}) criado ✓")

    # ── Sócios ─────────────────────────────────

    def _seed_socios(self):
        self.stdout.write("\n  🧑‍🤝‍🧑 Criando sócios de exemplo...")
        socios = []
        for dados in SOCIOS_DEV:
            socio, created = Socio.objects.get_or_create(
                cpf=dados["cpf"],
                defaults=dados,
            )
            status = "criado ✓" if created else "já existe — pulando"
            self.stdout.write(f"     • {socio.nome} — {status}")
            socios.append(socio)
        return socios

    # ── Parceiros & Benefícios ─────────────────

    def _seed_parceiros(self):
        self.stdout.write("\n  🏢 Criando parceiros e benefícios de exemplo...")
        for dados in PARCEIROS_DEV:
            beneficios = dados.pop("beneficios")
            parceiro, created = Parceiro.objects.get_or_create(
                nome_empresa=dados["nome_empresa"],
                defaults=dados,
            )
            if created:
                for b in beneficios:
                    Beneficio.objects.create(parceiro=parceiro, **b)
                self.stdout.write(f"     • {parceiro.nome_empresa} + {len(beneficios)} benefício(s) ✓")
            else:
                self.stdout.write(f"     • {parceiro.nome_empresa} já existe — pulando")

    # ── Mensalidades ───────────────────────────

    def _seed_mensalidades(self, socios):
        self.stdout.write("\n  💰 Criando mensalidades de exemplo...")
        meses = [
            date(2026, 9, 1),
            date(2026, 10, 1),
            date(2026, 11, 1),
        ]
        status_ciclo = ["PAGO", "PAGO", "PENDENTE"]

        for socio in socios[:3]:  # só 3 primeiros para não encher demais
            for mes, st in zip(meses, status_ciclo):
                obj, created = Mensalidade.objects.get_or_create(
                    socio=socio,
                    mes_referencia=mes,
                    defaults={
                        "valor": 20.00,
                        "status_pagamento": st,
                        "data_pagamento": date(mes.year, mes.month, 10) if st == "PAGO" else None,
                    },
                )
                if created:
                    self.stdout.write(f"     • {socio.nome} — {mes.strftime('%m/%Y')} ({st}) ✓")

    # ── Resumo de credenciais ──────────────────

    def _print_credentials(self):
        self.stdout.write(self.style.HTTP_INFO("─" * 50))
        self.stdout.write(self.style.HTTP_INFO("  🔑 Credenciais criadas:"))
        self.stdout.write(self.style.HTTP_INFO("─" * 50))
        self.stdout.write("  Admin Django + API:")
        self.stdout.write("    usuário : admin")
        self.stdout.write("    senha   : admin@123")
        self.stdout.write("    perfil  : ADMIN (acessa /dashboard)")
        self.stdout.write("")
        self.stdout.write("  Sócio de teste:")
        self.stdout.write("    usuário : socio.teste")
        self.stdout.write("    senha   : socio@123")
        self.stdout.write("    perfil  : SOCIO (acessa /dashboard)")
        self.stdout.write(self.style.HTTP_INFO("─" * 50))
        self.stdout.write(self.style.WARNING("  ⚠️  Troque as senhas em produção!"))
        self.stdout.write(self.style.HTTP_INFO("─" * 50 + "\n"))
