# 🚀 ACAM Logic - API Backend

Este diretório contém o código-fonte da API backend desenvolvida em **Django REST Framework (DRF)** para o gerenciamento de sócios, mensalidades, parceiros, benefícios e configurações da **Associação Comunitária da Agrovila Massangano (ACAM)**.

---

## 📋 Pré-requisitos

* **Python** `3.12` ou superior (requerido pelo Django 6.1+)
* **Git**

---

## ⚙️ Configuração do Ambiente Local (Desenvolvimento)

Siga os passos abaixo para clonar e rodar o projeto localmente:

### 1. Clonar o Repositório
```bash
git clone https://github.com/SEU-USUARIO/acam-logic-source.git
cd acam-logic-source/api
```

### 2. Criar e Ativar o Ambiente Virtual (`.venv`)
```bash
python -m venv .venv

# Ativando no PowerShell (Windows):
.\.venv\Scripts\Activate.ps1

# Ativando no Git Bash (Windows):
source .venv/Scripts/activate

# Ativando no Linux / macOS:
source .venv/bin/activate
```

### 3. Instalar as Dependências
```bash
pip install -r requirements.txt
```

### 4. Executar as Migrações e Popular Dados Iniciais
```bash
python manage.py migrate

# Cria configurações base, admin e dados iniciais:
python manage.py seed

# (Opcional) Para popular também dados fictícios de desenvolvimento:
python manage.py seed --mode=dev
```

### 5. Executar o Servidor de Desenvolvimento
```bash
python manage.py runserver
```
A API estará acessível em: `http://127.0.0.1:8000/api/` e o painel administrativo em `http://127.0.0.1:8000/admin/`.

---

## ☁️ Deploy e Instalação no PythonAnywhere

Siga este passo a passo para hospedar e configurar a API no servidor **PythonAnywhere**:

> **Importante:** Como o projeto utiliza **Django 6.1**, certifique-se de usar **Python 3.12 ou 3.13** no PythonAnywhere. Caso essas versões não apareçam na sua conta, acesse **Account > System image** no painel do PythonAnywhere e selecione a imagem de sistema mais recente.

### Passo 1: Clonar o projeto no Console Bash
1. No painel do PythonAnywhere, vá na aba **Consoles** e clique em **Bash** para abrir um novo terminal.
2. Clone o repositório na pasta raiz do seu usuário (`~`):
   ```bash
   git clone https://github.com/SEU-USUARIO/acam-logic-source.git
   cd ~/acam-logic-source/api
   ```
   *(Substitua a URL acima pela URL do seu repositório Git).*

### Passo 2: Criar o Ambiente Virtual e Instalar Dependências
Ainda no console **Bash**, crie o ambiente virtual com `mkvirtualenv` (substitua `python3.13` por `python3.12` se preferir) e instale os pacotes:

```bash
mkvirtualenv --python=python3.13 acam-venv
pip install -r ~/acam-logic-source/api/requirements.txt
```

> **Dica:** Sempre que abrir um novo console Bash no futuro e precisar rodar comandos do Django, ative o ambiente com `workon acam-venv`.

### Passo 3: Configurar `STATIC_ROOT` e Coletar Arquivos Estáticos
Para que o painel `/admin/` e a interface navegável do Django REST Framework carreguem o CSS corretamente no PythonAnywhere:

1. Verifique se o arquivo `api/setup/settings.py` possui o `STATIC_ROOT` definido logo abaixo de `STATIC_URL = 'static/'`. Caso ainda não tenha, adicione:
   ```python
   STATIC_URL = 'static/'
   STATIC_ROOT = BASE_DIR / 'staticfiles'
   ```
2. No console **Bash** (dentro de `~/acam-logic-source/api` e com `acam-venv` ativo), execute as migrações, o seed inicial e a coleta de arquivos estáticos:
   ```bash
   cd ~/acam-logic-source/api
   python manage.py migrate
   python manage.py seed
   python manage.py collectstatic --noinput
   ```
   *(Se desejar criar um superusuário personalizado para o `/admin/`, rode também `python manage.py createsuperuser`).*

### Passo 4: Criar a Web App no Painel do PythonAnywhere
1. Vá até a aba **Web** (abra em uma nova guia do navegador) e clique em **Add a new web app**.
2. Avance na confirmação de domínio (`SEU_USUARIO.pythonanywhere.com`).
3. Escolha **Manual configuration** *(não selecione a opção "Django", pois ela cria um projeto novo do zero e ignora o nosso virtualenv)*.
4. Selecione a **mesma versão do Python** usada no Passo 2 (ex.: **Python 3.13**) e conclua o assistente.

### Passo 5: Configurar Caminhos e Virtualenv na Aba Web
Na página de configuração da aba **Web** (substitua `SEU_USUARIO` pelo seu nome de usuário no PythonAnywhere, respeitando maiúsculas e minúsculas):

1. **Seção Code:**
   * **Source code:** `/home/SEU_USUARIO/acam-logic-source/api`
   * **Working directory:** `/home/SEU_USUARIO/acam-logic-source/api`
2. **Seção Virtualenv:**
   * Clique em *Enter path to a virtualenv* e informe:
     ```text
     /home/SEU_USUARIO/.virtualenvs/acam-venv
     ```

### Passo 6: Configurar o Arquivo WSGI
1. Ainda na aba **Web**, na seção **Code**, clique no link de **WSGI configuration file** (ex.: `/var/www/seu_usuario_pythonanywhere_com_wsgi.py`).
2. **Apague todo o conteúdo** padrão do arquivo e substitua pelo código abaixo (trocando `SEU_USUARIO` pelo seu usuário do PythonAnywhere):

```python
import os
import sys

# Caminho para a pasta 'api' (onde fica o manage.py)
path = '/home/SEU_USUARIO/acam-logic-source/api'
if path not in sys.path:
    sys.path.insert(0, path)

# Variáveis de ambiente opcionais (produção / e-mail SMTP / URL do front-end)
os.environ['FRONTEND_URL'] = 'https://seu-frontend.vercel.app'
# os.environ['EMAIL_BACKEND'] = 'django.core.mail.backends.smtp.EmailBackend'
# os.environ['EMAIL_HOST'] = 'smtp.gmail.com'
# os.environ['EMAIL_PORT'] = '587'
# os.environ['EMAIL_USE_TLS'] = 'True'
# os.environ['EMAIL_HOST_USER'] = 'seu-email@gmail.com'
# os.environ['EMAIL_HOST_PASSWORD'] = 'sua-senha-de-app'
# os.environ['DEFAULT_FROM_EMAIL'] = 'ACAM <seu-email@gmail.com>'

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'setup.settings')

from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
```
3. Clique no botão **Save** no canto superior direito do editor.

### Passo 7: Mapear Arquivos Estáticos (Static Files)
1. Volte para a aba **Web** e role até a seção **Static files**.
2. Adicione o seguinte mapeamento:
   * **URL:** `/static/`
   * **Directory:** `/home/SEU_USUARIO/acam-logic-source/api/staticfiles`

### Passo 8: Ajustes Recomendados de Produção (`settings.py`) e Reload
1. Em produção, recomenda-se ajustar em `api/setup/settings.py`:
   * `DEBUG = False`
   * `ALLOWED_HOSTS = ['SEU_USUARIO.pythonanywhere.com', 'localhost', '127.0.0.1']`
   * Restringir o CORS trocando `CORS_ALLOW_ALL_ORIGINS = True` por `CORS_ALLOWED_ORIGINS = ['https://seu-frontend.vercel.app']`.
2. Role até o topo da aba **Web** e clique no botão verde **Reload `seu_usuario.pythonanywhere.com`**.
3. Teste acessando:
   * Resumo público da API: `https://SEU_USUARIO.pythonanywhere.com/api/publico/resumo/`
   * Painel Admin: `https://SEU_USUARIO.pythonanywhere.com/admin/`

> **Nota sobre envio de e-mail em contas gratuitas:** Contas *Free* do PythonAnywhere possuem restrição de rede externa e permitem conexões SMTP apenas para servidores na lista branca oficial (como `smtp.gmail.com` na porta `587` usando Senha de App).

### 🔄 Como Atualizar o Servidor Após Novos Commits
Sempre que enviar alterações novas para o repositório Git, abra o console **Bash** no PythonAnywhere e execute:

```bash
workon acam-venv
cd ~/acam-logic-source/api
git pull
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
```
Em seguida, vá até a aba **Web** e clique em **Reload**.

---

## 🗄️ Principais Models (`core`)

* **Socio:** Dados cadastrais, endereço e status (`ATIVO` / `INATIVO`) dos associados da comunidade.
* **UsuarioCustom:** Conta de autenticação por e-mail (`ADMIN` ou `SOCIO`), cargo na associação, fluxo de solicitação/aprovação de vínculo com `Socio` e sincronização cadastral.
* **Mensalidade:** Controle financeiro mensal por sócio (`PENDENTE`, `PAGO`, `ATRASADO`).
* **Parceiro:** Empresas, clínicas e prestadores de serviço conveniados à associação.
* **Beneficio:** Descontos, vantagens e regras vinculadas a cada parceiro.
* **Configuracao:** Parâmetros dinâmicos do sistema (tema visual, dados institucionais, preferências de notificação por e-mail).

---

## 🔌 Endpoints Principais da API

* **Público:** `GET /api/publico/resumo/`
* **Autenticação & Conta:**
  * `POST /api/auth/login/` e `POST /api/auth/refresh/`
  * `POST /api/auth/registro/` e `GET/PATCH /api/auth/me/`
  * `POST /api/auth/senha/alterar/`, `POST /api/auth/senha/esqueci/`, `POST /api/auth/senha/redefinir/`
  * `POST /api/auth/solicitar-vinculo/` e `POST /api/auth/reenviar-solicitacao/`
* **Gestão (CRUD):**
  * Sócios: `/api/socios/`
  * Mensalidades: `/api/mensalidades/`
  * Parceiros: `/api/parceiros/`
  * Benefícios: `/api/beneficios/`
  * Usuários: `/api/usuarios/`
  * Configurações: `/api/configuracoes/`
* **Dashboard:** `GET /api/dashboard/`

---

## 💻 Conexão com o Front-End (React + Vite)

* Aponte a variável de ambiente da URL base da API no front-end para `http://127.0.0.1:8000/api` localmente ou `https://SEU_USUARIO.pythonanywhere.com/api` em produção.
* Utilize sempre barra no final das rotas ao fazer requisições HTTP (ex.: `socios/`, `auth/login/`).
