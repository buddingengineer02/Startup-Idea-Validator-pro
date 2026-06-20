import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Ensure the logs directory exists immediately so that the FileHandler doesn't throw an error on startup
os.makedirs("logs", exist_ok=True)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler("logs/backend.log", encoding="utf-8")
    ]
)
logger = logging.getLogger("startup_validator")

from app.core.database import init_db
from app.api.auth import router as auth_router
from app.api.ideas import router as ideas_router
from app.api.advisor import router as advisor_router
from app.api.admin import router as admin_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup actions
    logger.info("Initializing Startup Idea Validator Pro backend services...")
    try:
        await init_db()
        logger.info("SQLite database and local storage folders initialized successfully.")
    except Exception as e:
        logger.critical(f"Failed to initialize SQLite database and storage directories: {e}")
    yield
    # Shutdown actions
    logger.info("Shutting down Startup Idea Validator Pro backend services...")

app = FastAPI(
    title="Startup Idea Validator Pro API",
    description="FastAPI + SQLite + ChromaDB RAG + LangGraph AI validation backend.",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configurations - Allow local Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins for local portfolio demos
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

# Include API sub-routers
app.include_router(auth_router, prefix="/api")
app.include_router(ideas_router, prefix="/api")
app.include_router(advisor_router, prefix="/api")
app.include_router(admin_router, prefix="/api")

@app.get("/")
def read_root():
    return {
        "status": "online",
        "project": "Startup Idea Validator Pro",
        "version": "1.0.0",
        "api_docs": "/docs"
    }
