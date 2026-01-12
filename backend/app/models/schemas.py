from typing import Optional, List, Any
from pydantic import BaseModel
from datetime import datetime


# ============ Project Schemas ============

class ProjectCreate(BaseModel):
    theme: str
    genre: Optional[str] = None
    target_audience: Optional[str] = None
    writing_style: str = "narrative"
    tone: str = "neutral"
    num_chapters: int = 10
    chapter_word_count: int = 3000
    llm_provider: str = "openai"
    llm_model: str = "gpt-4o"


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    theme: Optional[str] = None
    genre: Optional[str] = None
    target_audience: Optional[str] = None
    writing_style: Optional[str] = None
    tone: Optional[str] = None
    num_chapters: Optional[int] = None
    chapter_word_count: Optional[int] = None
    llm_provider: Optional[str] = None
    llm_model: Optional[str] = None


class ProjectResponse(BaseModel):
    id: int
    title: Optional[str]
    theme: str
    genre: Optional[str]
    target_audience: Optional[str]
    writing_style: str
    tone: str
    num_chapters: int
    chapter_word_count: int
    status: str
    llm_provider: str
    llm_model: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ============ Outline Schemas ============

class ChapterOutline(BaseModel):
    chapter_number: int
    title: str
    abstract: str
    target_word_count: int


class OutlineResponse(BaseModel):
    id: int
    project_id: int
    book_title: Optional[str]
    abstract: Optional[str]
    table_of_contents: Optional[List[ChapterOutline]]
    is_approved: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class OutlineUpdate(BaseModel):
    book_title: Optional[str] = None
    abstract: Optional[str] = None
    table_of_contents: Optional[List[ChapterOutline]] = None


# ============ Chapter Schemas ============

class ChapterResponse(BaseModel):
    id: int
    project_id: int
    chapter_number: int
    title: Optional[str]
    abstract: Optional[str]
    content: Optional[str]
    word_count: int
    target_word_count: int
    version: int
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class FeedbackCreate(BaseModel):
    content: str


class FeedbackResponse(BaseModel):
    id: int
    chapter_id: int
    content: str
    is_processed: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ============ Citation Schemas ============

class CitationResponse(BaseModel):
    id: int
    project_id: int
    source_url: Optional[str]
    source_title: Optional[str]
    source_author: Optional[str]
    content_snippet: Optional[str]
    chapter_number: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True


# ============ API Key Schemas ============

class APIKeyCreate(BaseModel):
    provider: str
    api_key: str
    default_model: Optional[str] = None


class APIKeyResponse(BaseModel):
    provider: str
    is_configured: bool
    default_model: Optional[str] = None
    updated_at: datetime


# ============ Export Schemas ============

class ExportRequest(BaseModel):
    format: str  # "latex" or "docx"


class ExportResponse(BaseModel):
    filename: str
    format: str
    download_url: str


# ============ Agent Task Schemas ============

class TaskStatus(BaseModel):
    task_id: str
    status: str  # "pending", "running", "completed", "failed"
    progress: float  # 0-100
    message: Optional[str] = None
    result: Optional[Any] = None
