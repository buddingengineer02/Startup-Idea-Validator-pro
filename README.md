# Startup Idea Validator Pro – Internship Edition (SQLite)

Startup Idea Validator Pro is a local-first, production-ready AI SaaS application built for assessing and validating startup concepts. Optimized for internship demonstrations, local portfolios, and consumer laptops, this codebase uses a lightweight, container-free architecture with a SQLite database, local ChromaDB vector store, and a LangGraph multi-agent orchestration workflow.

---

## Key Architecture Highlights

*   **Local-First Database:** SQLite (via `aiosqlite` and `SQLAlchemy` async session engine) with zero mandatory configuration.
*   **Local Document RAG:** PyPDF text extraction coupled with lazy-loaded local embeddings (`sentence-transformers/all-MiniLM-L6-v2`) and local `ChromaDB` storage (stored under `./chroma_db`).
*   **Orchestration AI Layer:** LangGraph multi-agent state-chart sequence routing through 5 specialized agents (with local Demo Mode bypass).
*   **Report Generation:** Standardized, styled PDF scorecard reports compiled dynamically using Python's `ReportLab` library (stored under `./reports`).
*   **Security:** Standard JWT cookie-less session credentials (using `python-jose` and `bcrypt`).
*   **Frontend UI:** Dark glassmorphic SaaS dashboard theme crafted in React, Vite, TypeScript, Tailwind CSS, and Recharts.

---

## 5-Agent LangGraph Workflow

The validation sequence passes through five distinct agents operating on the state:

1.  **Idea Analysis Agent:** Critiques the core value proposition, problem severity, and solution alignment.
2.  **Market Research Agent:** Assesses market sizing, target client pain points, growth drivers, and entry barriers.
3.  **SWOT Agent:** Compiles a structured analysis list (Strengths, Weaknesses, Opportunities, Threats).
4.  **Recommendation Agent:** Outlines immediate steps, mid-term actions, pivot strategies, and a final verdict.
5.  **Validation Score Agent:** Scores (0-100) the venture on Innovation, Feasibility, Market Potential, Scalability, and Risk, calculating the overall success rating.

---

## Directory Structure

```
startup-idea-validator/
├── app/
│   ├── api/
│   │   ├── admin.py            # Administrative platform aggregates
│   │   ├── advisor.py          # AI Chat room history & message handler
│   │   ├── auth.py             # User register/login & auth dependencies
│   │   └── ideas.py            # Startup submit, pypdf extraction, & PDF reports
│   ├── core/
│   │   ├── config.py           # Environment Pydantic configurations
│   │   ├── database.py         # SQLAlchemy aiosqlite engine & folder creation
│   │   └── security.py         # Bcrypt hashing & JWT token generators
│   ├── models/
│   │   └── database.py         # Declarative mapping models
│   ├── schemas/
│   │   └── schemas.py          # Pydantic serialization models
│   ├── services/
│   │   ├── chroma.py           # Local ChromaDB vector query interface
│   │   ├── embeddings.py       # Lazy-loaded sentence-transformers model
│   │   └── pdf_generator.py    # ReportLab executive scorecard compiler
│   ├── workflows/
│   │   └── validator_workflow.py # LangGraph compiled workflow
│   └── main.py                 # Lifespan startup coordinator & CORS middleware
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ProtectedRoute.tsx # Route security wrapper
│   │   │   └── Sidebar.tsx        # Navigation panel
│   │   ├── pages/
│   │   │   ├── AIAdvisor.tsx      # Consulting advisor chat screen
│   │   │   ├── AdminDashboard.tsx # Server analytics panel
│   │   │   ├── Dashboard.tsx      # Validation dashboard
│   │   │   ├── IdeaDetails.tsx    # SWOT scorecard detailed metrics
│   │   │   └── IdeaForm.tsx       # Concept submission and drop-zone
│   │   ├── store/
│   │   │   └── authStore.ts       # Zustand state auth store & Axios base client
│   │   ├── App.tsx                # Client routing tables
│   │   ├── index.css              # Glassmorphic Tailwind stylesheets
│   │   └── main.tsx               # DOM mount entrypoint
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── package.json
├── requirements.txt
├── .env.example
├── .env
└── README.md
```

---

## Installation & Running

### 1. Environment Configurations
Ensure your `.env` file is initialized in the project root:
```env
ENV=development
DATABASE_URL=sqlite+aiosqlite:///./startup_validator.db
OPENROUTER_API_KEY=
DEFAULT_MODEL=deepseek/deepseek-chat:free
LANGCHAIN_API_KEY=
JWT_SECRET=supersecretjwtsecretkey123!startupvalidatorprointernship
```

### 2. Backend Installation (FastAPI)
Open a terminal in the root directory:
```bash
# Initialize virtual environment
python -m venv venv

# Activate on Windows
venv\Scripts\activate

# Install requirements
pip install -r requirements.txt

# Start FastAPI server
python -m uvicorn app.main:app --reload
```
The backend server will launch on `http://localhost:8000`. You can inspect the Swagger API documents on `/docs`.

### 3. Frontend Installation (React)
Open a second terminal window in the `frontend` subdirectory:
```bash
# Install dependencies
npm install

# Start Vite developer server
npm run dev
```
Vite will serve the client app on `http://localhost:5173`.

---

## Demo Mode vs. Live OpenRouter Mode

*   **Demo Mode (Default):** If `OPENROUTER_API_KEY` is left blank inside your `.env`, the system automatically defaults to **Demo Mode**. The LangGraph workflow and AI Advisor Chat will generate highly contextualized, detailed business critiques, validation scorecards, and interactive chat answers fully locally based on your inputs with *zero* API fees or network lag.
*   **Live Mode:** Providing an `OPENROUTER_API_KEY` will route validation tasks to live models on OpenRouter, with failovers cycling from DeepSeek-Chat to Qwen-32B and Llama-70B.

---

## Admin Access
To make testing easier: **The first user who registers on a fresh SQLite database is automatically granted Administrator privileges.** Register your account first to access the **Admin Panel** from the sidebar, which visualizes system users, validations run, average score gauges, model token usage, and industry distributions.
