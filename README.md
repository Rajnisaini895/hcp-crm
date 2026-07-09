# HCP CRM – AI-First Healthcare Professional Interaction Management

An AI-first CRM system for pharmaceutical/biotech field representatives to log and manage interactions with Healthcare Professionals (HCPs). Features a dual-mode **Log Interaction Screen** — structured form or conversational AI chat — powered by **LangGraph + Groq (gemma2-9b-it)**.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│  React Frontend (Redux)    ←→    FastAPI Backend            │
│  ┌───────────────────┐           ┌────────────────────────┐ │
│  │ Log Interaction   │           │ /api/hcps              │ │
│  │  ├ Structured Form│           │ /api/interactions      │ │
│  │  └ AI Chat        │──────────▶│ /api/agent/chat        │ │
│  │ HCP Directory     │           │                        │ │
│  │ Dashboard         │           │  LangGraph Agent       │ │
│  │ History           │           │  ┌─────────────────┐   │ │
│  └───────────────────┘           │  │ gemma2-9b-it    │   │ │
│                                  │  │ (Groq API)      │   │ │
│                                  │  └─────────────────┘   │ │
│                                  │         ↓              │ │
│                                  │  5 Agent Tools:        │ │
│                                  │  • log_interaction     │ │
│                                  │  • edit_interaction    │ │
│                                  │  • get_hcp_profile     │ │
│                                  │  • get_interaction_    │ │
│                                  │    history             │ │
│                                  │  • schedule_follow_up  │ │
│                                  └────────────────────────┘ │
│                                            ↓                │
│                                  PostgreSQL Database        │
└─────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer       | Technology |
|-------------|-----------|
| Frontend    | React 18, Redux Toolkit, React Router v6, CSS Modules |
| Font        | Google Inter |
| Backend     | Python 3.11+, FastAPI, SQLAlchemy 2.0 |
| AI Agent    | LangGraph (ReAct graph), LangChain Core |
| LLM         | Groq — `gemma2-9b-it` (primary), `llama-3.3-70b-versatile` (context) |
| Database    | PostgreSQL (or MySQL via DATABASE_URL swap) |

---

## LangGraph Agent — 5 Tools

| Tool | Purpose |
|------|---------|
| **log_interaction** | Captures interaction data and calls `gemma2-9b-it` to generate a 2-3 sentence professional summary + extract key_topics, objections, sentiment, next_steps |
| **edit_interaction** | Modifies fields of an existing logged interaction; optionally re-runs LLM summarization on updated notes |
| **get_hcp_profile** | Retrieves full HCP profile + 5 most recent interactions |
| **get_interaction_history** | Lists interactions with optional HCP/rep filters |
| **schedule_follow_up** | Creates a dated, prioritized follow-up task linked to an HCP and/or interaction |

The agent uses a **ReAct-style LangGraph graph**: `agent → tools → agent → … → END`. The LLM autonomously decides which tools to invoke based on natural language input.

---

## Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL (or MySQL)
- A [Groq API key](https://console.groq.com/)

---

## Setup & Run

### 1. Clone and configure

```bash
git clone <your-repo-url>
cd "Log Interaction"
```

### 2. Database

```sql
-- PostgreSQL
CREATE DATABASE hcp_crm;
```

### 3. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and fill in:
#   DATABASE_URL=postgresql://user:password@localhost:5432/hcp_crm
#   GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxx

# Start the server
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.  
Interactive docs: `http://localhost:8000/docs`

On first startup, 5 sample HCPs are seeded automatically.

### 4. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm start
```

The app opens at `http://localhost:3000`.

---

## Key Features

### Log Interaction Screen
- **Structured Form**: Select HCP, fill interaction details, pick products from a multi-select chip grid, write notes, click "Preview AI Summary" to see the LLM output before saving.
- **AI Chat**: Describe the interaction in natural language. The LangGraph agent extracts data, calls the `log_interaction` tool, saves to DB, and replies with a structured summary.

### Dashboard
- KPI stats: total HCPs, interactions, pending follow-ups, positive outcomes.
- Recent interaction list with AI summaries.
- Key Opinion Leader (KOL) HCP list.

### HCP Directory
- Search by name/institution, filter by specialty.
- Cards showing prescriber segment, territory, KOL status.

### Interaction History
- Chronological list of all interactions.
- Shows AI-generated summary, extracted key topics, outcome badge, and source (Form vs AI Chat).

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/hcps/` | List all HCPs |
| POST | `/api/hcps/` | Create HCP |
| GET | `/api/hcps/{id}` | Get HCP by ID |
| PUT | `/api/hcps/{id}` | Update HCP |
| GET | `/api/interactions/` | List interactions |
| POST | `/api/interactions/` | Log interaction (form) |
| PUT | `/api/interactions/{id}` | Edit interaction |
| POST | `/api/interactions/summarize` | Preview AI summary |
| POST | `/api/agent/chat` | Send message to LangGraph agent |
| GET | `/health` | Health check |

---

## Environment Variables

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/hcp_crm
GROQ_API_KEY=gsk_your_key_here
ALLOWED_ORIGINS=http://localhost:3000
```

---

## Project Structure

```
Log Interaction/
├── backend/
│   ├── main.py              # FastAPI app + seeding
│   ├── database.py          # SQLAlchemy engine + session
│   ├── models.py            # ORM models: HCP, Interaction, FollowUp
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── crud.py              # Database operations
│   ├── requirements.txt
│   ├── .env.example
│   ├── routers/
│   │   ├── hcps.py          # HCP CRUD endpoints
│   │   ├── interactions.py  # Interaction endpoints
│   │   └── agent.py         # LangGraph agent endpoint
│   └── agent/
│       ├── graph.py         # LangGraph ReAct graph
│       ├── tools.py         # 5 agent tools with Groq LLM
│       └── prompts.py       # System + summarization prompts
└── frontend/
    ├── public/index.html
    ├── package.json
    └── src/
        ├── App.js
        ├── index.js / index.css
        ├── api/client.js
        ├── store/
        │   ├── index.js
        │   └── slices/      # hcpSlice, interactionSlice, agentSlice
        ├── components/
        │   ├── layout/      # Layout, Sidebar, Header
        │   ├── hcp/         # HCPSelector
        │   ├── interactions/ # InteractionForm
        │   └── chat/        # ChatInterface
        └── pages/
            ├── DashboardPage.jsx
            ├── LogInteractionPage.jsx
            ├── HCPsPage.jsx
            └── InteractionHistoryPage.jsx
```
