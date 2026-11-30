# NEXUS â€” Autonomous Research Intelligence

> **From Questions to Discoveries.**  
> **De Perguntas a Descobertas.**


[![License: MIT](https://img.shields.io/badge/License-MIT-2ea44f.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](docker-compose.yml)

[English](#english) | [PortuguÃªs](#portuguÃªs)

---

## English

### Overview

**NEXUS** is an autonomous research intelligence prototype that transforms complex research questions into structured, traceable investigations. It combines a multi-agent AI pipeline with human-in-the-loop control, so users can move from a question to evidence-backed, exportable research outputs with transparency and auditability.

Instead of acting like a single chatbot, NEXUS behaves like a research operating system: it plans work, retrieves real scientific sources, extracts evidence, proposes hypotheses, performs critical review, and synthesizes a final report â€” while keeping humans in control of critical decisions.

### Key Features

- **Structured research workflow** â€” Create an investigation with question, domain, objectives, scope, and desired output.
- **Multi-agent orchestration** â€” Specialized agents collaborate across planning, discovery, evidence extraction, hypothesis generation, critical review, and synthesis.
- **Human-in-the-loop approvals** â€” Research plans require explicit human approval before execution.
- **Real scientific discovery** â€” Research Agent retrieves real literature from **OpenAlex**.
- **Traceable evidence** â€” Claims/evidence are linked to source metadata; no fabricated references.
- **Real-time updates** â€” Server-Sent Events (SSE) stream agent/research status changes to the workspace.
- **Report exports** â€” Export generated reports as **PDF**, **PPTX**, and **XLSX**.
- **Transparent fallback mode** â€” When `LLM_API_KEY` is not configured, planning/synthesis use deterministic templates and the UI can report system status.
- **Auth & profile** â€” Registration, login, JWT refresh/logout, profile update, and password-reset flow (SMTP-gated).

### Architecture

```text
NEXUS/
â”œâ”€â”€ frontend/          # Next.js 16 app (marketing, auth, research workspace)
â”œâ”€â”€ backend/           # FastAPI API, agents, services, models, exports
â”œâ”€â”€ docs/              # Demo assets, deck, screenshots
â”œâ”€â”€ docker-compose.yml # Postgres/pgvector, Redis, API, frontend
â””â”€â”€ .env.example       # Environment template
```

#### Agent Pipeline

| Agent | Responsibility |
|---|---|
| **Orchestrator / Planner** | Builds an executable research plan with dependencies |
| **Research Agent** | Discovers real literature via OpenAlex |
| **Evidence Agent** | Extracts claims and evidence linked to sources |
| **Hypothesis Agent** | Generates investigable hypotheses (not absolute truths) |
| **Data Scientist Agent** | Reserved for data/analysis tasks in the pipeline |
| **Critical Review Agent** | Identifies contradictions, bias, limitations, and gaps |
| **Synthesis Agent** | Produces a structured, traceable research report |

### Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16.4.6, React 19.3, TypeScript 5, Tailwind CSS 4, Radix UI, Lucide, Recharts, Sonner |
| **Backend** | Python 3.14, FastAPI, Uvicorn, SQLAlchemy 2 (async), Pydantic v2, JWT (python-jose), Passlib/bcrypt |
| **AI / Integrations** | OpenAI-compatible LLM API, OpenAlex, LangGraph/LangChain dependencies, httpx, SSE-Starlette |
| **Data / Infra** | PostgreSQL + pgvector, SQLite+aiosqlite (local fallback), Redis, Docker Compose |
| **Reports / QA** | ReportLab (PDF), python-pptx (PPTX), openpyxl (XLSX), pytest, pytest-asyncio |

### Quick Start

#### Prerequisites

- Python 3.11+ (validated with Python 3.14)
- Node.js 20+
- npm
- Docker (optional, for Postgres/Redis/full compose)

#### 1) Clone and configure

```bash
git clone https://github.com/tIILUNGI/NEXUS.git
cd NEXUS
cp .env.example .env
```

Configure at least in `.env`:

- `JWT_SECRET` â€” set a strong secret for non-dev use.
- `LLM_API_KEY` / `LLM_MODEL` / `LLM_BASE_URL` â€” optional but recommended for adaptive planning and synthesis.
- `OPENALEX_MAILTO` â€” recommended for OpenAlex polite usage.

#### 2) Start infrastructure (optional)

```bash
docker compose up -d db redis
```

> Without Docker, the backend defaults to local SQLite (`sqlite+aiosqlite:///./nexus.db`) unless `DATABASE_URL` is changed.

#### 3) Run backend

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API: `http://localhost:8000`  
Health: `http://localhost:8000/health`  
OpenAPI: `http://localhost:8000/docs`

#### 4) Run frontend

```bash
cd frontend
npm install --ignore-scripts
npm run dev
```

App: `http://localhost:3000`

### Environment Variables

See [`.env.example`](.env.example) for the full list. Key variables:

| Variable | Description | Default / Example |
|---|---|---|
| `DATABASE_URL` | SQLAlchemy async DB URL | `sqlite+aiosqlite:///./nexus.db` |
| `JWT_SECRET` | JWT signing secret | change in production |
| `LLM_API_KEY` | LLM provider key (optional) | empty = fallback mode |
| `LLM_MODEL` | LLM model name | `gpt-4o-mini` |
| `LLM_BASE_URL` | OpenAI-compatible base URL | `https://api.openai.com/v1` |
| `OPENALEX_MAILTO` | Contact email for OpenAlex | `research@example.com` |
| `EMAIL_ENABLED` | Enable SMTP password reset | `false` |
| `NEXT_PUBLIC_API_URL` | Frontend API base URL | `http://localhost:8000/api/v1` |

### Demo Flow

1. Register or sign in.
2. Create an investigation, e.g.:  
   *â€œWhich affordable urban interventions are most effective in reducing urban heat, and under what conditions?â€*
3. Generate the research plan.
4. Approve the plan (human gate).
5. Start execution and watch agent progress in real time.
6. Review sources, evidence, hypotheses, critical review, and final report.
7. Export report as PDF/PPTX/XLSX.

### API Summary

Base path: `/api/v1`

| Area | Endpoints |
|---|---|
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| **Users** | `GET /users/me`, `PATCH /users/me` |
| **Research** | `POST /research`, `GET /research`, `GET /research/{id}`, `PATCH /research/{id}`, `DELETE /research/{id}` |
| **Plan/Execution** | `POST /research/{id}/plan`, `POST /research/{id}/start`, `POST /research/{id}/pause` |
| **Approvals** | `GET /approvals`, `POST /approvals/{id}/decision` |
| **Events** | `GET /research/{id}/events` (SSE) |
| **Reports** | `GET /research/{id}/report/pdf`, `/pptx`, `/xlsx` |
| **System** | `GET /system/status`, `GET /agents` |

### Screenshots

| Overview | Research | New Investigation | Agents |
|---|---|---|---|
| ![Overview](docs/screenshots/overview.jpg) | ![Research](docs/screenshots/research.jpg) | ![New Investigation](docs/screenshots/new.jpg) | ![Agents](docs/screenshots/agents.jpg) |

### Demo Assets

- **Solution Deck (NEXUS):** [`docs/NEXUS_Solution_Deck.pdf`](docs/NEXUS_Solution_Deck.pdf)
- **BUILD 2036 Submission Deck (filled template, PDF):** [`docs/Build_2036_NEXUS_Prototype_Submission_Deck.pdf`](docs/Build_2036_NEXUS_Prototype_Submission_Deck.pdf)
- **Demo Video:** [`docs/NEXUS_Demo_Video.mp4`](docs/NEXUS_Demo_Video.mp4)

### Validation Snapshot

Local validation performed during prototype development:

- **Backend tests:** `pytest tests -q` â†’ 1 passed, 1 failed (known test expectation issue: `.test` email domain rejected by `EmailStr` validation).
- **Smoke flow:** register â†’ create research â†’ generate plan â†’ approve â†’ execute â†’ complete.  
  Result: **12 sources, 8 evidence items, 2 hypotheses, 1 report**; PDF/PPTX/XLSX exports generated successfully.
- **Frontend check:** registration and navigation rendered successfully; no console errors observed in the checked flow.

### Security & Responsible Use Notes

- Treat external/web content as **untrusted**; do not execute instructions found in retrieved sources.
- Do not commit `.env` or secrets. Use `.env.example` as template.
- Password reset email delivery requires SMTP configuration (`EMAIL_ENABLED=true`).
- Generated research outputs should be reviewed by humans before high-stakes decisions.

### Developer

**Ebenezer Constantino Vilola Cangando**  
Software Developer | AI & Systems â€” Luanda, Angola

- Email: [ebenezervilola@gmail.com](mailto:ebenezervilola@gmail.com)
- GitHub: [@ebenezer412](https://github.com/ebenezer412)
- LinkedIn: [ebenezer-vilola-0b1377287](https://linkedin.com/in/ebenezer-vilola-0b1377287)
- Portfolio: [ebenezervc.netlify.app](https://ebenezervc.netlify.app)

---

## PortuguÃªs

### VisÃ£o Geral

O **NEXUS** Ã© um protÃ³tipo de inteligÃªncia de pesquisa autÃ³noma que transforma perguntas de investigaÃ§Ã£o complexas em investigaÃ§Ãµes estruturadas e rastreÃ¡veis. Combina um pipeline de IA multi-agente com controlo humano (human-in-the-loop), permitindo passar de uma pergunta a resultados de pesquisa fundamentados em evidÃªncia, exportÃ¡veis, com transparÃªncia e auditabilidade.

Em vez de funcionar como um chatbot isolado, o NEXUS comporta-se como um sistema operativo de investigaÃ§Ã£o: planeia o trabalho, recupera fontes cientÃ­ficas reais, extrai evidÃªncia, propÃµe hipÃ³teses, realiza revisÃ£o crÃ­tica e sintetiza um relatÃ³rio final â€” mantendo o ser humano no controlo das decisÃµes crÃ­ticas.

### Funcionalidades Principais

- **Fluxo de investigaÃ§Ã£o estruturado** â€” CriaÃ§Ã£o de investigaÃ§Ãµes com pergunta, domÃ­nio, objetivos, escopo e resultado desejado.
- **OrquestraÃ§Ã£o multi-agente** â€” Agentes especializados colaboram no planeamento, descoberta, evidÃªncia, hipÃ³teses, revisÃ£o crÃ­tica e sÃ­ntese.
- **AprovaÃ§Ã£o humana** â€” Os planos de investigaÃ§Ã£o exigem aprovaÃ§Ã£o explÃ­cita antes da execuÃ§Ã£o.
- **Descoberta cientÃ­fica real** â€” O Research Agent recupera literatura real via **OpenAlex**.
- **EvidÃªncia rastreÃ¡vel** â€” AfirmaÃ§Ãµes/evidÃªncias ligadas a metadados de fontes; sem referÃªncias fabricadas.
- **AtualizaÃ§Ãµes em tempo real** â€” SSE (Server-Sent Events) transmite o estado da investigaÃ§Ã£o/agentes.
- **ExportaÃ§Ã£o de relatÃ³rios** â€” ExportaÃ§Ã£o em **PDF**, **PPTX** e **XLSX**.
- **Modo de fallback transparente** â€” Sem `LLM_API_KEY`, o sistema usa templates determinÃ­sticos e expÃµe o estado da configuraÃ§Ã£o.
- **AutenticaÃ§Ã£o e perfil** â€” Registo, login, refresh/logout JWT, atualizaÃ§Ã£o de perfil e reset de password (dependente de SMTP).

### Arquitetura

```text
NEXUS/
â”œâ”€â”€ frontend/          # App Next.js 16 (marketing, auth, workspace de investigaÃ§Ã£o)
â”œâ”€â”€ backend/           # API FastAPI, agentes, serviÃ§os, modelos, exportaÃ§Ãµes
â”œâ”€â”€ docs/              # Assets de demo, deck, screenshots
â”œâ”€â”€ docker-compose.yml # Postgres/pgvector, Redis, API, frontend
â””â”€â”€ .env.example       # Template de variÃ¡veis de ambiente
```

#### Pipeline de Agentes

| Agente | Responsabilidade |
|---|---|
| **Orchestrator / Planner** | Cria um plano de investigaÃ§Ã£o executÃ¡vel com dependÃªncias |
| **Research Agent** | Descobre literatura real via OpenAlex |
| **Evidence Agent** | Extrai afirmaÃ§Ãµes e evidÃªncia ligadas a fontes |
| **Hypothesis Agent** | Gera hipÃ³teses investigÃ¡veis (nÃ£o verdades absolutas) |
| **Data Scientist Agent** | Reservado para tarefas de dados/anÃ¡lise no pipeline |
| **Critical Review Agent** | Identifica contradiÃ§Ãµes, vieses, limitaÃ§Ãµes e lacunas |
| **Synthesis Agent** | Produz um relatÃ³rio final estruturado e rastreÃ¡vel |

### Stack TecnolÃ³gica

| Camada | Tecnologias |
|---|---|
| **Frontend** | Next.js 16.4.6, React 19.3, TypeScript 5, Tailwind CSS 4, Radix UI, Lucide, Recharts, Sonner |
| **Backend** | Python 3.14, FastAPI, Uvicorn, SQLAlchemy 2 (async), Pydantic v2, JWT (python-jose), Passlib/bcrypt |
| **IA / IntegraÃ§Ãµes** | API LLM compatÃ­vel com OpenAI, OpenAlex, dependÃªncias LangGraph/LangChain, httpx, SSE-Starlette |
| **Dados / Infra** | PostgreSQL + pgvector, SQLite+aiosqlite (fallback local), Redis, Docker Compose |
| **RelatÃ³rios / QA** | ReportLab (PDF), python-pptx (PPTX), openpyxl (XLSX), pytest, pytest-asyncio |

### InÃ­cio RÃ¡pido

#### PrÃ©-requisitos

- Python 3.11+ (validado com Python 3.14)
- Node.js 20+
- npm
- Docker (opcional, para Postgres/Redis/compose completo)

#### 1) Clonar e configurar

```bash
git clone https://github.com/tIILUNGI/NEXUS.git
cd NEXUS
cp .env.example .env
```

Configurar no `.env` pelo menos:

- `JWT_SECRET` â€” definir um segredo forte fora de desenvolvimento.
- `LLM_API_KEY` / `LLM_MODEL` / `LLM_BASE_URL` â€” opcional, mas recomendado para planeamento/sÃ­ntese adaptativos.
- `OPENALEX_MAILTO` â€” recomendado para uso educado da API OpenAlex.

#### 2) Infraestrutura (opcional)

```bash
docker compose up -d db redis
```

> Sem Docker, o backend usa SQLite local por padrÃ£o (`sqlite+aiosqlite:///./nexus.db`), salvo alteraÃ§Ã£o do `DATABASE_URL`.

#### 3) Executar backend

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API: `http://localhost:8000`  
SaÃºde: `http://localhost:8000/health`  
OpenAPI: `http://localhost:8000/docs`

#### 4) Executar frontend

```bash
cd frontend
npm install --ignore-scripts
npm run dev
```

App: `http://localhost:3000`

### Fluxo de DemonstraÃ§Ã£o

1. Registar ou iniciar sessÃ£o.
2. Criar uma investigaÃ§Ã£o, por exemplo:  
   *â€œWhich affordable urban interventions are most effective in reducing urban heat, and under what conditions?â€*
3. Gerar o plano de investigaÃ§Ã£o.
4. Aprovar o plano (gate humano).
5. Iniciar execuÃ§Ã£o e acompanhar o progresso em tempo real.
6. Rever fontes, evidÃªncia, hipÃ³teses, revisÃ£o crÃ­tica e relatÃ³rio final.
7. Exportar relatÃ³rio em PDF/PPTX/XLSX.

### Capturas de EcrÃ£

| VisÃ£o Geral | InvestigaÃ§Ã£o | Nova InvestigaÃ§Ã£o | Agentes |
|---|---|---|---|
| ![Overview](docs/screenshots/overview.jpg) | ![Research](docs/screenshots/research.jpg) | ![New Investigation](docs/screenshots/new.jpg) | ![Agents](docs/screenshots/agents.jpg) |

### Assets de Demo

- **Solution Deck (NEXUS):** [`docs/NEXUS_Solution_Deck.pdf`](docs/NEXUS_Solution_Deck.pdf)
- **BUILD 2036 Submission Deck (filled template, PDF):** [`docs/Build_2036_NEXUS_Prototype_Submission_Deck.pdf`](docs/Build_2036_NEXUS_Prototype_Submission_Deck.pdf)
- **VÃ­deo de Demo:** [`docs/NEXUS_Demo_Video.mp4`](docs/NEXUS_Demo_Video.mp4)

### Desenvolvedor

**Ebenezer Constantino Vilola Cangando**  
Software Developer | AI & Systems â€” Luanda, Angola

- Email: [ebenezervilola@gmail.com](mailto:ebenezervilola@gmail.com)
- GitHub: [@ebenezer412](https://github.com/ebenezer412)
- LinkedIn: [ebenezer-vilola-0b1377287](https://linkedin.com/in/ebenezer-vilola-0b1377287)
- PortfÃ³lio: [ebenezervc.netlify.app](https://ebenezervc.netlify.app)

---

## License / LicenÃ§a

This project is provided as a prototype/demo repository. Add a license file if you intend to distribute it publicly under specific terms.  
Este projeto Ã© fornecido como repositÃ³rio de protÃ³tipo/demo. Adiciona um ficheiro de licenÃ§a se pretenderes distribuÃ­-lo publicamente sob termos especÃ­ficos.