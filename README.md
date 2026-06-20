# Startup Idea Validator Pro

AI-powered startup validation platform that helps entrepreneurs evaluate business ideas using multi-agent AI workflows, market analysis, SWOT generation, validation scoring, and investor-style recommendations.

---

## Overview

Startup Idea Validator Pro is a full-stack AI application designed to help entrepreneurs validate startup ideas before investing significant time and resources. The platform combines AI-driven analysis, Retrieval-Augmented Generation (RAG), and structured business evaluation techniques to generate actionable insights and strategic recommendations.

---

## Key Features

* User Authentication (JWT)
* Startup Idea Submission & Validation
* PDF Upload & Knowledge Extraction
* ChromaDB Vector Search (RAG)
* LangGraph Multi-Agent Workflow
* SWOT Analysis Generation
* Validation Scoring Engine
* AI Startup Advisor Chat
* PDF Report Generation
* Admin Dashboard & Analytics

---

## AI Validation Workflow

The platform uses a 5-Agent LangGraph workflow:

1. Idea Analysis Agent
2. Market Research Agent
3. SWOT Analysis Agent
4. Recommendation Agent
5. Validation Score Agent

Each agent contributes specialized insights to generate a comprehensive startup evaluation report.

---

## Technology Stack

### Frontend

* React
* TypeScript
* Vite
* Tailwind CSS
* Recharts

### Backend

* FastAPI
* SQLAlchemy
* SQLite
* JWT Authentication
* ReportLab

### AI & RAG

* LangGraph
* ChromaDB
* Sentence Transformers (all-MiniLM-L6-v2)
* OpenRouter
* DeepSeek
* Qwen
* Llama Models

---

## System Architecture

```text
React Frontend
      │
      ▼
FastAPI Backend
      │
      ▼
LangGraph Multi-Agent Workflow
      │
      ├── ChromaDB Vector Store
      ├── SQLite Database
      ├── OpenRouter LLMs
      └── ReportLab PDF Generator
```

