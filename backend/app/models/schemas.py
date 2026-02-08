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


# ============ Character Management Schemas ============

class CharacterCreate(BaseModel):
    name: str
    role: Optional[str] = None
    age: Optional[str] = None
    gender: Optional[str] = None
    occupation: Optional[str] = None
    physical_description: Optional[str] = None
    image_url: Optional[str] = None
    personality_traits: Optional[List[str]] = None
    backstory: Optional[str] = None
    motivations: Optional[str] = None
    goals: Optional[str] = None
    fears: Optional[str] = None
    strengths: Optional[List[str]] = None
    weaknesses: Optional[List[str]] = None
    arc_description: Optional[str] = None
    first_appearance: Optional[int] = None
    speech_patterns: Optional[str] = None
    catchphrases: Optional[List[str]] = None
    notes: Optional[str] = None


class CharacterUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    age: Optional[str] = None
    gender: Optional[str] = None
    occupation: Optional[str] = None
    physical_description: Optional[str] = None
    image_url: Optional[str] = None
    personality_traits: Optional[List[str]] = None
    backstory: Optional[str] = None
    motivations: Optional[str] = None
    goals: Optional[str] = None
    fears: Optional[str] = None
    strengths: Optional[List[str]] = None
    weaknesses: Optional[List[str]] = None
    arc_description: Optional[str] = None
    first_appearance: Optional[int] = None
    speech_patterns: Optional[str] = None
    catchphrases: Optional[List[str]] = None
    notes: Optional[str] = None


class CharacterResponse(BaseModel):
    id: int
    project_id: int
    name: str
    role: Optional[str]
    age: Optional[str]
    gender: Optional[str]
    occupation: Optional[str]
    physical_description: Optional[str]
    image_url: Optional[str]
    personality_traits: Optional[List[str]]
    backstory: Optional[str]
    motivations: Optional[str]
    goals: Optional[str]
    fears: Optional[str]
    strengths: Optional[List[str]]
    weaknesses: Optional[List[str]]
    arc_description: Optional[str]
    first_appearance: Optional[int]
    speech_patterns: Optional[str]
    catchphrases: Optional[List[str]]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CharacterRelationshipCreate(BaseModel):
    character_id: int
    related_character_id: int
    relationship_type: str
    description: Optional[str] = None


class CharacterRelationshipResponse(BaseModel):
    id: int
    project_id: int
    character_id: int
    related_character_id: int
    relationship_type: str
    description: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# ============ World Building Schemas ============

class WorldLocationCreate(BaseModel):
    name: str
    location_type: Optional[str] = None
    description: Optional[str] = None
    significance: Optional[str] = None
    atmosphere: Optional[str] = None
    image_url: Optional[str] = None
    parent_location_id: Optional[int] = None
    chapters_featured: Optional[List[int]] = None
    notes: Optional[str] = None


class WorldLocationUpdate(BaseModel):
    name: Optional[str] = None
    location_type: Optional[str] = None
    description: Optional[str] = None
    significance: Optional[str] = None
    atmosphere: Optional[str] = None
    image_url: Optional[str] = None
    parent_location_id: Optional[int] = None
    chapters_featured: Optional[List[int]] = None
    notes: Optional[str] = None


class WorldLocationResponse(BaseModel):
    id: int
    project_id: int
    name: str
    location_type: Optional[str]
    description: Optional[str]
    significance: Optional[str]
    atmosphere: Optional[str]
    image_url: Optional[str]
    parent_location_id: Optional[int]
    chapters_featured: Optional[List[int]]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class WorldEventCreate(BaseModel):
    title: str
    description: Optional[str] = None
    event_type: Optional[str] = None
    date_description: Optional[str] = None
    timeline_order: Optional[int] = None
    related_characters: Optional[List[int]] = None
    related_locations: Optional[List[int]] = None
    chapter_reference: Optional[int] = None
    notes: Optional[str] = None


class WorldEventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    event_type: Optional[str] = None
    date_description: Optional[str] = None
    timeline_order: Optional[int] = None
    related_characters: Optional[List[int]] = None
    related_locations: Optional[List[int]] = None
    chapter_reference: Optional[int] = None
    notes: Optional[str] = None


class WorldEventResponse(BaseModel):
    id: int
    project_id: int
    title: str
    description: Optional[str]
    event_type: Optional[str]
    date_description: Optional[str]
    timeline_order: Optional[int]
    related_characters: Optional[List[int]]
    related_locations: Optional[List[int]]
    chapter_reference: Optional[int]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class WorldLoreCreate(BaseModel):
    title: str
    category: Optional[str] = None
    content: Optional[str] = None
    term: Optional[str] = None
    definition: Optional[str] = None
    notes: Optional[str] = None


class WorldLoreUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    content: Optional[str] = None
    term: Optional[str] = None
    definition: Optional[str] = None
    notes: Optional[str] = None


class WorldLoreResponse(BaseModel):
    id: int
    project_id: int
    title: str
    category: Optional[str]
    content: Optional[str]
    term: Optional[str]
    definition: Optional[str]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ============ Writing Analytics Schemas ============

class WritingSessionCreate(BaseModel):
    start_time: datetime
    end_time: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    words_written: int = 0
    chapters_worked_on: Optional[List[int]] = None
    session_type: Optional[str] = None
    notes: Optional[str] = None


class WritingSessionResponse(BaseModel):
    id: int
    project_id: int
    start_time: datetime
    end_time: Optional[datetime]
    duration_minutes: Optional[int]
    words_written: int
    chapters_worked_on: Optional[List[int]]
    session_type: Optional[str]
    notes: Optional[str]

    class Config:
        from_attributes = True


class WritingGoalCreate(BaseModel):
    goal_type: str  # daily, weekly, monthly, total
    target_words: int
    current_words: int = 0
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class WritingGoalUpdate(BaseModel):
    current_words: Optional[int] = None
    is_completed: Optional[bool] = None


class WritingGoalResponse(BaseModel):
    id: int
    project_id: int
    goal_type: str
    target_words: int
    current_words: int
    start_date: Optional[datetime]
    end_date: Optional[datetime]
    is_completed: bool
    completed_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class WritingAnalyticsResponse(BaseModel):
    total_words: int
    total_chapters: int
    completed_chapters: int
    total_sessions: int
    total_writing_time_minutes: int
    average_words_per_session: float
    current_streak_days: int
    longest_streak_days: int
    words_today: int
    words_this_week: int
    words_this_month: int
    daily_word_counts: dict  # date: word_count


# ============ Research Notes Schemas ============

class ResearchNoteCreate(BaseModel):
    title: str
    content: Optional[str] = None
    source_url: Optional[str] = None
    source_title: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    related_chapters: Optional[List[int]] = None
    related_characters: Optional[List[int]] = None


class ResearchNoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    source_url: Optional[str] = None
    source_title: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    related_chapters: Optional[List[int]] = None
    related_characters: Optional[List[int]] = None


class ResearchNoteResponse(BaseModel):
    id: int
    project_id: int
    title: str
    content: Optional[str]
    source_url: Optional[str]
    source_title: Optional[str]
    category: Optional[str]
    tags: Optional[List[str]]
    related_chapters: Optional[List[int]]
    related_characters: Optional[List[int]]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
