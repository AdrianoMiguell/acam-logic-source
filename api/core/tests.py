from datetime import date
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient
from .models import Socio, Parceiro, Beneficio, Mensalidade, Configuracao

User = get_user_model()


class PermissoesSocioDashboardTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        self.socio_1 = Socio.objects.create(
            nome="João Sócio",
            cpf="111.111.111-11",
            email="joao@acam.org",
            telefone="(87) 99999-0001",
            status="ATIVO",
        )
        self.socio_2 = Socio.objects.create(
            nome="Maria Outra",
            cpf="222.222.222-22",
            email="maria@acam.org",
            telefone="(87) 99999-0002",
            status="INATIVO",
        )

        self.admin_user = User.objects.create_user(
            username="admin",
            email="admin@acam.org",
            password="pass123",
            perfil="ADMIN",
            is_staff=True,
        )
        self.socio_user = User.objects.create_user(
            username="joao",
            email="joao@acam.org",
            password="pass123",
            perfil="SOCIO",
            socio=self.socio_1,
        )
        self.socio_sem_vinculo = User.objects.create_user(
            username="semvinculo",
            email="semvinculo@acam.org",
            password="pass123",
            perfil="SOCIO",
        )

        self.parceiro = Parceiro.objects.create(
            nome_empresa="Clínica Teste",
            ramo_atividade="Saúde",
            telefone="(87) 3861-0000",
        )
        self.beneficio = Beneficio.objects.create(
            parceiro=self.parceiro,
            descricao="20% de desconto",
            regras="Apresentar carteirinha",
        )

        self.mensalidade_1 = Mensalidade.objects.create(
            socio=self.socio_1,
            mes_referencia=date(2026, 5, 1),
            valor=20.00,
            status_pagamento="PAGO",
            data_pagamento=date(2026, 5, 5),
        )
        self.mensalidade_2 = Mensalidade.objects.create(
            socio=self.socio_2,
            mes_referencia=date(2026, 5, 1),
            valor=20.00,
            status_pagamento="PENDENTE",
        )

    def test_socio_so_visualiza_proprios_dados_e_mensalidades(self):
        self.client.force_authenticate(user=self.socio_user)

        res_socios = self.client.get("/api/socios/")
        self.assertEqual(res_socios.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_socios.data), 1)
        self.assertEqual(res_socios.data[0]["id"], self.socio_1.id)

        # Não pode acessar detalhe de outro sócio
        res_outro = self.client.get(f"/api/socios/{self.socio_2.id}/")
        self.assertEqual(res_outro.status_code, status.HTTP_404_NOT_FOUND)

        res_mens = self.client.get("/api/mensalidades/")
        self.assertEqual(res_mens.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_mens.data), 1)
        self.assertEqual(res_mens.data[0]["id"], self.mensalidade_1.id)

    def test_socio_sem_vinculo_nao_ve_dados_de_outros(self):
        self.client.force_authenticate(user=self.socio_sem_vinculo)

        self.assertEqual(self.client.get("/api/socios/").data, [])
        self.assertEqual(self.client.get("/api/mensalidades/").data, [])

    def test_socio_bloqueado_para_criar_editar_e_excluir(self):
        self.client.force_authenticate(user=self.socio_user)

        # Sócios
        self.assertEqual(
            self.client.post("/api/socios/", {"nome": "Novo", "cpf": "333.333.333-33", "telefone": "123"}).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.patch(f"/api/socios/{self.socio_1.id}/", {"status": "INATIVO"}).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.delete(f"/api/socios/{self.socio_1.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Mensalidades
        self.assertEqual(
            self.client.post("/api/mensalidades/", {"socio": self.socio_1.id, "mes_referencia": "2026-06-01", "valor": 20}).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.patch(f"/api/mensalidades/{self.mensalidade_1.id}/", {"status_pagamento": "PENDENTE"}).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Parceiros & Benefícios (leitura permitida, escrita bloqueada)
        self.assertEqual(self.client.get("/api/parceiros/").status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.client.post("/api/parceiros/", {"nome_empresa": "X", "telefone": "123"}).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.delete(f"/api/parceiros/{self.parceiro.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post("/api/beneficios/", {"parceiro": self.parceiro.id, "descricao": "Y"}).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.delete(f"/api/beneficios/{self.beneficio.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Configurações & Usuários
        self.assertEqual(
            self.client.post("/api/configuracoes/chave/tema/", {"valor": "vinho-elegante"}).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(self.client.get("/api/usuarios/").status_code, status.HTTP_403_FORBIDDEN)

    def test_dashboard_ofusca_metricas_gerais_para_socio(self):
        self.client.force_authenticate(user=self.socio_user)
        res = self.client.get("/api/dashboard/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertNotIn("socios_indicadores", res.data)
        self.assertNotIn("metricas_comunidade", res.data)
        self.assertIn("meu_resumo", res.data)
        self.assertTrue(res.data["meu_resumo"]["vinculado"])
        self.assertEqual(res.data["meu_resumo"]["mensalidades_pagas"], 1)
        self.assertEqual(res.data["meu_resumo"]["mensalidades_pendentes"], 0)

    def test_admin_mantem_acesso_total(self):
        self.client.force_authenticate(user=self.admin_user)

        res_socios = self.client.get("/api/socios/")
        self.assertEqual(res_socios.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_socios.data), 2)

        res_dash = self.client.get("/api/dashboard/")
        self.assertEqual(res_dash.status_code, status.HTTP_200_OK)
        self.assertIn("socios_indicadores", res_dash.data)
        self.assertEqual(res_dash.data["socios_indicadores"]["total"], 2)

        res_cfg = self.client.post("/api/configuracoes/chave/tema/", {"valor": "padrao"})
        self.assertIn(res_cfg.status_code, (status.HTTP_200_OK, status.HTTP_201_CREATED))
        self.assertTrue(Configuracao.objects.filter(chave="tema").exists())


class CadastroEAprovacaoTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin_user = User.objects.create_user(
            username="Admin Geral",
            email="admin@acam.org",
            password="pass123",
            perfil="ADMIN",
            is_staff=True,
        )
        self.socio = Socio.objects.create(
            nome="Novo Associado",
            cpf="999.999.999-99",
            email="novo@acam.org",
            telefone="(87) 99999-9999",
            status="ATIVO",
        )

    def payload_cadastro(self, **extra):
        dados = {
            "nome_completo": "Novo Associado da Silva",
            "email": "novo@acam.org",
            "password": "secret123",
            "password_confirm": "secret123",
            "cpf": "52998224725",
            "telefone": "87999112233",
            "data_nascimento": "1990-05-20",
            "cep": "56300000",
            "bairro": "Massangano",
            "rua": "Rua das Flores",
            "numero": "120",
            "complemento": "Casa azul",
        }
        dados.update(extra)
        return dados

    def test_cadastro_rejeita_cpf_invalido_duplicado_e_nome_incompleto(self):
        self.assertEqual(
            self.client.post("/api/auth/registro/", self.payload_cadastro(cpf="111.111.111-11")).status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(
            self.client.post("/api/auth/registro/", self.payload_cadastro(nome_completo="Fulano")).status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(
            self.client.post("/api/auth/registro/", self.payload_cadastro(data_nascimento="2999-01-01")).status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(self.client.post("/api/auth/registro/", self.payload_cadastro()).status_code, 201)
        # Mesmo CPF (em outro formato) com outro e-mail
        res = self.client.post(
            "/api/auth/registro/",
            self.payload_cadastro(email="outro@acam.org", cpf="529.982.247-25"),
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("cpf", res.data)

    def test_auto_cadastro_fica_pendente_ate_admin_validar(self):
        # 1. Usuário se cadastra pelo link público (mesmo tentando enviar perfil ADMIN)
        res_reg = self.client.post("/api/auth/registro/", self.payload_cadastro(perfil="ADMIN"))
        self.assertEqual(res_reg.status_code, status.HTTP_201_CREATED, res_reg.data)
        self.assertFalse(res_reg.data["is_active"])
        self.assertEqual(res_reg.data["perfil"], "SOCIO")
        self.assertEqual(res_reg.data["cidade"], "Petrolina")
        self.assertEqual(res_reg.data["estado"], "PE")

        novo = User.objects.get(pk=res_reg.data["id"])
        self.assertEqual(novo.first_name, "Novo")
        self.assertEqual(novo.last_name, "Associado da Silva")
        self.assertRegex(novo.username, r"^novo\d{4,}$")
        self.assertEqual(novo.cpf, "529.982.247-25")
        self.assertEqual(novo.telefone, "(87) 99911-2233")
        self.assertEqual(novo.cargo_associacao, "Membro")
        self.assertEqual(novo.cep, "56300-000")

        novo_id = res_reg.data["id"]

        # 2. Tentativa de login antes da validação deve falhar com código account_pending_approval
        res_login_pendente = self.client.post(
            "/api/auth/login/",
            {"email": "novo@acam.org", "password": "secret123"},
        )
        self.assertEqual(res_login_pendente.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(res_login_pendente.data.get("code"), "account_pending_approval")

        # 3. Admin valida a conta e vincula ao cadastro de sócio
        self.client.force_authenticate(user=self.admin_user)
        res_aprovar = self.client.patch(
            f"/api/usuarios/{novo_id}/",
            {"is_active": True, "socio": self.socio.id},
        )
        self.assertEqual(res_aprovar.status_code, status.HTTP_200_OK)
        self.assertTrue(res_aprovar.data["is_active"])

        # 4. Agora o login funciona normalmente
        self.client.force_authenticate(user=None)
        res_login_ok = self.client.post(
            "/api/auth/login/",
            {"email": "novo@acam.org", "password": "secret123"},
        )
        self.assertEqual(res_login_ok.status_code, status.HTTP_200_OK)
        self.assertIn("access", res_login_ok.data)


class ContaEdicaoESenhaTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="admin1", email="admin@acam.org", password="pass123",
            perfil="ADMIN", is_staff=True, first_name="Ad", last_name="Min",
        )
        self.user = User.objects.create_user(
            username="maria1234", email="maria@acam.org", password="oldpass1",
            perfil="SOCIO", first_name="Maria", last_name="Souza",
            cpf="529.982.247-25",
        )

    def test_usuario_edita_proprios_dados_mas_nao_o_perfil(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.patch("/api/auth/me/", {
            "nome_completo": "Maria Souza Lima",
            "bairro": "Centro",
            "perfil": "ADMIN",
            "is_active": False,
        })
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.last_name, "Souza Lima")
        self.assertEqual(self.user.bairro, "Centro")
        self.assertEqual(self.user.perfil, "SOCIO")
        self.assertTrue(self.user.is_active)

    def test_usuario_nao_usa_cpf_de_outro(self):
        User.objects.create_user(username="x1", email="x@acam.org", password="p123456", cpf="111.444.777-35")
        self.client.force_authenticate(user=self.user)
        res = self.client.patch("/api/auth/me/", {"cpf": "11144477735"})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin_nao_edita_dados_pessoais_mas_bloqueia_e_remove(self):
        self.client.force_authenticate(user=self.admin)
        self.client.patch(f"/api/usuarios/{self.user.id}/", {"first_name": "Hack", "email": "h@x.org", "cpf": "000"})
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, "Maria")
        self.assertEqual(self.user.email, "maria@acam.org")

        res = self.client.patch(f"/api/usuarios/{self.user.id}/", {"is_active": False})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertFalse(self.user.is_active)

        self.assertEqual(self.client.post("/api/usuarios/", {}).status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        # Exclusão permanente bloqueada por segurança; usa-se recusar/desvincular
        self.assertEqual(self.client.delete(f"/api/usuarios/{self.user.id}/").status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        rec = self.client.post(f"/api/usuarios/{self.user.id}/recusar/")
        self.assertEqual(rec.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.status_solicitacao, "RECUSADO")

    def test_alterar_senha_logado(self):
        self.client.force_authenticate(user=self.user)
        ruim = self.client.post("/api/auth/senha/alterar/", {
            "senha_atual": "errada", "nova_senha": "novasenha1", "nova_senha_confirm": "novasenha1"})
        self.assertEqual(ruim.status_code, status.HTTP_400_BAD_REQUEST)
        ok = self.client.post("/api/auth/senha/alterar/", {
            "senha_atual": "oldpass1", "nova_senha": "novasenha1", "nova_senha_confirm": "novasenha1"})
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("novasenha1"))

    def test_recuperacao_de_senha_por_email(self):
        from django.core import mail
        import re

        # E-mail inexistente: mesma resposta, nenhum e-mail enviado
        res = self.client.post("/api/auth/senha/esqueci/", {"email": "naoexiste@acam.org"})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 0)

        res = self.client.post("/api/auth/senha/esqueci/", {"email": "maria@acam.org"})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 1)
        m = re.search(r"uid=([^&\s]+)&token=([^\s]+)", mail.outbox[0].body)
        uid, token = m.group(1), m.group(2)

        res = self.client.post("/api/auth/senha/redefinir/", {
            "uid": uid, "token": "token-invalido",
            "nova_senha": "brandnew1", "nova_senha_confirm": "brandnew1"})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

        res = self.client.post("/api/auth/senha/redefinir/", {
            "uid": uid, "token": token,
            "nova_senha": "brandnew1", "nova_senha_confirm": "brandnew1"})
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        # Token não pode ser reutilizado
        res = self.client.post("/api/auth/senha/redefinir/", {
            "uid": uid, "token": token,
            "nova_senha": "outra123", "nova_senha_confirm": "outra123"})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

        login = self.client.post("/api/auth/login/", {"email": "maria@acam.org", "password": "brandnew1"})
        self.assertEqual(login.status_code, status.HTTP_200_OK)

    def test_conta_pendente_nao_recebe_link_de_senha(self):
        from django.core import mail
        self.user.is_active = False
        self.user.save()
        self.client.post("/api/auth/senha/esqueci/", {"email": "maria@acam.org"})
        self.assertEqual(len(mail.outbox), 0)


class NotificacoesEmailEPendenciasTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="admin_notif",
            email="admin@acam.org",
            password="pass123",
            perfil="ADMIN",
            is_staff=True,
            first_name="Admin",
            last_name="Chefe",
        )

    def _payload_novo(self, email="carlos@acam.org", cpf="52998224725"):
        return {
            "nome_completo": "Carlos Silva",
            "email": email,
            "password": "secret123",
            "password_confirm": "secret123",
            "cpf": cpf,
            "telefone": "(87) 98888-7766",
            "data_nascimento": "1988-03-10",
            "cep": "56300000",
            "bairro": "Massangano",
            "rua": "Rua A",
            "numero": "10",
            "complemento": "",
        }

    def test_novo_cadastro_envia_email_para_usuario_e_admins_e_aprovacao_avisa_usuario(self):
        from django.core import mail

        res = self.client.post("/api/auth/registro/", self._payload_novo())
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        # 2 e-mails: 1 para o usuário + 1 para os admins
        self.assertEqual(len(mail.outbox), 2)
        destinatarios = [m.to for m in mail.outbox]
        self.assertIn(["carlos@acam.org"], destinatarios)
        self.assertIn(["admin@acam.org"], destinatarios)

        # Endpoint de pendências reflete a nova conta aguardando validação
        self.client.force_authenticate(user=self.admin)
        pend = self.client.get("/api/usuarios/pendencias/")
        self.assertEqual(pend.status_code, status.HTTP_200_OK)
        self.assertEqual(pend.data["aguardando_validacao_count"], 1)

        # Ao aprovar a conta (ainda sem vínculo de sócio), envia e-mail de aprovação
        mail.outbox.clear()
        novo_id = res.data["id"]
        self.client.patch(f"/api/usuarios/{novo_id}/", {"is_active": True})
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["carlos@acam.org"])
        self.assertIn("aprovada", mail.outbox[0].subject)

        # Agora aparece como aguardando vínculo com sócio
        pend2 = self.client.get("/api/usuarios/pendencias/")
        self.assertEqual(pend2.data["aguardando_validacao_count"], 0)
        self.assertEqual(pend2.data["sem_vinculo_socio_count"], 1)

    def test_configuracao_desativa_email_para_admins(self):
        from django.core import mail

        Configuracao.objects.create(
            chave="notificar_admin_novo_cadastro",
            nome="Notificar Admins",
            valor="false",
        )
        res = self.client.post("/api/auth/registro/", self._payload_novo())
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        # Apenas o usuário recebe; admin foi desativado
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["carlos@acam.org"])

    def test_endpoint_testar_email_dispara_mensagem(self):
        from django.core import mail

        self.client.force_authenticate(user=self.admin)
        res = self.client.post("/api/auth/email/testar/", {"email": "destino@acam.org"})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["enviados"], 1)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["destino@acam.org"])


class RecusaVinculoECooldownTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="admin_recusa",
            email="admin@acam.org",
            password="pass123",
            perfil="ADMIN",
            status_solicitacao="APROVADO",
            is_staff=True,
            first_name="Admin",
            last_name="Master",
        )
        self.socio_user = User.objects.create_user(
            username="socio_teste",
            email="socio@acam.org",
            password="pass123",
            perfil="SOCIO",
            status_solicitacao="PENDENTE",
            is_active=True,
            first_name="Sócio",
            last_name="Teste",
        )

    def test_criar_socio_automatico_e_vincular_limpa_pendencia(self):
        self.client.force_authenticate(user=self.admin)
        pend_antes = self.client.get("/api/usuarios/pendencias/")
        self.assertEqual(pend_antes.data["total_pendencias"], 1)

        res = self.client.patch(
            f"/api/usuarios/{self.socio_user.id}/",
            {
                "is_active": True,
                "perfil": "SOCIO",
                "criar_socio_automatico": True,
                "cpf_socio": "52998224725",
                "telefone_socio": "(87) 99911-2233",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.assertIsNotNone(res.data["socio"])
        self.assertEqual(res.data["status_solicitacao"], "APROVADO")

        pend_depois = self.client.get("/api/usuarios/pendencias/")
        self.assertEqual(pend_depois.data["total_pendencias"], 0)

    def test_recusa_tira_das_pendencias_e_aplica_cooldown_progressivo_no_reenvio(self):
        # 1ª recusa -> sai das pendências, mas permite 1º reenvio imediato
        self.client.force_authenticate(user=self.admin)
        res_rec1 = self.client.post(f"/api/usuarios/{self.socio_user.id}/recusar/")
        self.assertEqual(res_rec1.status_code, status.HTTP_200_OK)
        self.assertEqual(res_rec1.data["status_solicitacao"], "RECUSADO")
        self.assertEqual(res_rec1.data["recusas_count"], 1)

        pend = self.client.get("/api/usuarios/pendencias/")
        self.assertEqual(pend.data["total_pendencias"], 0)

        # Sócio logado reenvia na hora (1ª vez liberada)
        self.client.force_authenticate(user=self.socio_user)
        reenvio1 = self.client.post("/api/auth/solicitar-vinculo/")
        self.assertEqual(reenvio1.status_code, status.HTTP_200_OK)
        self.assertEqual(reenvio1.data["status_solicitacao"], "PENDENTE")

        # Volta a aparecer para o admin
        self.client.force_authenticate(user=self.admin)
        self.assertEqual(self.client.get("/api/usuarios/pendencias/").data["total_pendencias"], 1)

        # 2ª recusa -> agora ativa cooldown progressivo (5 minutos)
        res_rec2 = self.client.post(f"/api/usuarios/{self.socio_user.id}/recusar/")
        self.assertEqual(res_rec2.status_code, status.HTTP_200_OK)
        self.assertEqual(res_rec2.data["recusas_count"], 2)
        self.assertGreater(res_rec2.data["segundos_para_reenvio"], 0)

        # Tentativa imediata de reenvio deve retornar 429 Too Many Requests
        self.client.force_authenticate(user=self.socio_user)
        reenvio2 = self.client.post("/api/auth/solicitar-vinculo/")
        self.assertEqual(reenvio2.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertGreater(reenvio2.data["segundos_para_reenvio"], 0)

    def test_vinculo_automatico_1_clique_redireciona_dados_da_conta_e_cargo_associacao(self):
        # 1. Novo usuário se cadastra com telefone e endereço completos
        res_reg = self.client.post(
            "/api/auth/registro/",
            {
                "nome_completo": "Adriano Miguel dos Santos",
                "email": "adriano@acam.org",
                "password": "secret123",
                "password_confirm": "secret123",
                "cpf": "52998224725",
                "telefone": "+55 87 99123-4567",
                "data_nascimento": "2004-08-26",
                "cep": "56300000",
                "bairro": "Massangano",
                "rua": "Rua Principal",
                "numero": "45",
                "complemento": "Próximo à praça",
            },
        )
        self.assertEqual(res_reg.status_code, status.HTTP_201_CREATED, res_reg.data)
        user_id = res_reg.data["id"]

        # 2. Admin clica em "Vincular" (1 clique, sem redigitar CPF nem telefone!)
        self.client.force_authenticate(user=self.admin)
        res_vinc = self.client.post(f"/api/usuarios/{user_id}/vincular-automatico/", {})
        self.assertEqual(res_vinc.status_code, status.HTTP_200_OK, res_vinc.data)
        self.assertTrue(res_vinc.data["is_active"])
        self.assertIsNotNone(res_vinc.data["socio"])

        # 3. Confere se TODOS os dados da conta foram redirecionados para o Sócio criado
        socio_criado = Socio.objects.get(pk=res_vinc.data["socio"])
        self.assertEqual(socio_criado.nome, "Adriano Miguel dos Santos")
        self.assertEqual(socio_criado.cpf, "529.982.247-25")
        self.assertEqual(socio_criado.email, "adriano@acam.org")
        self.assertEqual(socio_criado.telefone, "(87) 99123-4567")
        self.assertEqual(str(socio_criado.data_nascimento), "2004-08-26")
        self.assertEqual(socio_criado.cep, "56300-000")
        self.assertEqual(socio_criado.bairro, "Massangano")
        self.assertEqual(socio_criado.rua, "Rua Principal")
        self.assertEqual(socio_criado.numero, "45")
        self.assertEqual(socio_criado.complemento, "Próximo à praça")

        # 4. Admin define status/função personalizada ("Outros") na associação
        res_cargo = self.client.patch(
            f"/api/usuarios/{user_id}/",
            {"cargo_associacao": "Responsável pelos Esportes"},
            format="json",
        )
        self.assertEqual(res_cargo.status_code, status.HTTP_200_OK)
        self.assertEqual(res_cargo.data["cargo_associacao"], "Responsável pelos Esportes")

        # 5. Quando o próprio sócio atualiza seu telefone/endereço em Meu Perfil, sincroniza com o Sócio,
        #    mas não consegue alterar por conta própria o cargo_associacao institucional
        usuario_obj = User.objects.get(pk=user_id)
        self.client.force_authenticate(user=usuario_obj)
        res_me = self.client.patch(
            "/api/auth/me/",
            {
                "telefone": "87988001122",
                "rua": "Avenida Nova",
                "cargo_associacao": "Presidente",
            },
            format="json",
        )
        self.assertEqual(res_me.status_code, status.HTTP_200_OK)
        self.assertEqual(res_me.data["cargo_associacao"], "Responsável pelos Esportes")

        socio_criado.refresh_from_db()
        self.assertEqual(socio_criado.telefone, "(87) 98800-1122")
        self.assertEqual(socio_criado.rua, "Avenida Nova")

    def test_salvar_configuracoes_contato_lote_e_mapa_publico(self):
        self.client.force_authenticate(user=self.admin)
        res = self.client.post(
            "/api/configuracoes/lote/",
            {
                "itens": [
                    {"chave": "contato_email", "valor": "organizacao@acam.com", "nome": "E-mail de Contato (Home)"},
                    {"chave": "contato_telefone", "valor": "(87) 92304-2931", "nome": "Telefone / WhatsApp de Contato (Home)"},
                    {"chave": "contato_endereco", "valor": "Rua Principal - Massangano, PE", "nome": "Endereço de Contato (Home)"},
                ]
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)

        self.client.force_authenticate(user=None)
        mapa = self.client.get("/api/configuracoes/mapa/")
        self.assertEqual(mapa.status_code, status.HTTP_200_OK)
        self.assertEqual(mapa.data["contato_email"], "organizacao@acam.com")
        self.assertEqual(mapa.data["contato_telefone"], "(87) 92304-2931")
        self.assertEqual(mapa.data["contato_endereco"], "Rua Principal - Massangano, PE")
