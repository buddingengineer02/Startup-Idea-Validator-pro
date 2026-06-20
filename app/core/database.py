import os
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from app.core.config import settings

DATABASE_URL = settings.DATABASE_URL

# For local sqlite+aiosqlite, disable check_same_thread
connect_args = {"check_same_thread": False} if "sqlite" in DATABASE_URL else {}

engine = create_async_engine(DATABASE_URL, connect_args=connect_args)
async_session_maker = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

class Base(DeclarativeBase):
    pass

async def get_db():
    async with async_session_maker() as session:
        try:
            yield session
        finally:
            await session.close()

def init_folders():
    # Make sure target directories exist on host filesystem
    for directory in [settings.UPLOAD_DIR, settings.REPORT_DIR, settings.CHROMA_DB_DIR, settings.LOGS_DIR]:
        os.makedirs(directory, exist_ok=True)

async def init_db():
    # Ensure system directories exist
    init_folders()
    
    # Import models to register them on Base metadata
    from app.models.database import User, StartupIdea, ChatMessage, TokenUsage
    
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
