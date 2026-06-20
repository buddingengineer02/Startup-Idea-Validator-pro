import datetime
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional, List, Dict, Any

# Authentication & User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str = Field(..., min_length=6, description="Password must be at least 6 characters")

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: int
    is_admin: bool
    created_at: datetime.datetime
    
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# Startup Idea Schemas
class StartupIdeaCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=150)
    description: str = Field(..., min_length=10)
    industry: str = Field(..., min_length=2, max_length=100)
    target_audience: str = Field(..., min_length=5, max_length=255)
    competitors: str = Field(..., min_length=5, max_length=255)
    problem_statement: str = Field(..., min_length=10)
    solution_summary: str = Field(..., min_length=10)

class StartupIdeaResponse(StartupIdeaCreate):
    id: int
    user_id: int
    validation_scores: Optional[Dict[str, float]] = None
    overall_score: Optional[float] = None
    swot_analysis: Optional[Dict[str, List[str]]] = None
    market_research: Optional[Dict[str, Any]] = None
    recommendations: Optional[Dict[str, Any]] = None
    pdf_path: Optional[str] = None
    created_at: datetime.datetime
    
    model_config = ConfigDict(from_attributes=True)

# Chat Schemas
class ChatMessageCreate(BaseModel):
    message: str

class ChatMessageResponse(BaseModel):
    id: int
    user_id: int
    idea_id: int
    sender: str
    message: str
    created_at: datetime.datetime
    
    model_config = ConfigDict(from_attributes=True)

# Admin Statistics Schemas
class IndustryCount(BaseModel):
    industry: str
    count: int

class AdminStatsResponse(BaseModel):
    total_users: int
    total_analyses: int
    average_score: float
    industry_distribution: List[IndustryCount]
    total_prompt_tokens: int
    total_completion_tokens: int
    success_rate: float
    model_usage: Dict[str, int]
