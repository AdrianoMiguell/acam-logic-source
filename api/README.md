# 🚀 ACAM Logic - API Backend

Este repositório contém o código-fonte da API backend desenvolvida em **Django REST Framework (DRF)** para o gerenciamento de sócios, parceiros e benefícios da associação.

---

## 📋 Pré-requisitos

Certifique-se de ter as seguintes ferramentas instaladas em sua máquina:
* **Python** (Versão 3.10 ou superior recomendada)
* **Git**

---

## ⚙️ Configuração do Ambiente de Desenvolvimento

Siga os passos abaixo para clonar e rodar o projeto localmente na sua máquina:

### 1. Clonar o Repositório
Abra o seu terminal e execute o comando git para clonar o projeto:
``` bash
git clone [https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git](https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git)
cd SEU-REPOSITORIO/api 
```

### 2. Criar e Ativar o Ambiente Virtual (.venv)
O ambiente virtual isola as dependências do projeto na sua máquina.

``` bash
    python -m venv .venv
    # Ativando no PowerShell:
    .\.venv\Scripts\Activate.ps1
    # Ativando no Git Bash / CMD:
    source .venv/Scripts/activate
```

### 3. Instalar as Dependências
Com o ambiente virtual ativado ((.venv) aparecerá no início da sua linha de comando), instale os pacotes necessários listados no requirements.txt:

```bash
    pip install -r requirements.txt
```
### 4. Executar as Migrações do Banco de Dados
Para criar o banco de dados SQLite local e estruturar as tabelas dos models:

```bash
    python manage.py migrate
```

### 5. Executar o Servidor de Desenvolvimento
Inicie a aplicação localmente:
```bash
    python manage.py runserver
```
A API estará acessível em: http://127.0.0.1:8000/

## 🗄️ Descrição dos Models (Banco de Dados)
O sistema é composto principal e estruturalmente pelos seguintes modelos localizados no app core:

- Socio:

    - Gerencia os associados da comunidade.

    - Campos principais: nome, email, cpf, telefone, data_cadastro e status (ex: ATIVO, INATIVO).

- Parceiro:

    - Armazena os dados dos parceiros comerciais ou prestadores de serviços (como médicos e comércios locais) conveniados à associação.

    - Campos principais: Informações institucionais, nome e contatos do parceiro.

- Beneficio:

    - Representa as vantagens ou descontos oferecidos aos sócios através dos parceiros.

    - Campos principais: titulo, descricao, preco / regras do benefício e relacionamentos.

## 🔌 Endpoints Principais da API
- Sócios: `GET /api/socios/`, `POST /api/socios/`

- Parceiros: `GET /api/parceiros/`, `POST /api/parceiros/`

- Benefícios: `GET /api/beneficios/`, `POST /api/beneficios/`

- Dashboard: `GET /api/dashboard/` _(Retorna indicadores consolidados para o front-end)_

## 💻 Conexão com o Front-End (React + Vite)
Se você for rodar o front-end em Vite + React consumindo esta API:

Certifique-se de que o pacote `django-cors-headers` está ativo para evitar bloqueios de CORS entre portas diferentes (`localhost:5173` e `127.0.0.1:8000`).

Utilize URLs terminadas com barra no final ao fazer requisições via Axios (ex: `api.post('socios/', dados)`).

