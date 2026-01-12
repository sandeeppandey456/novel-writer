from datetime import datetime
from enum import Enum
from typing import Optional, List
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON, Boolean
from sqlalchemy.orm import relationship

from app.core.database import Base


class ProjectStatus(str, Enum):
    DRAFT = "draft"
    OUTLINING = "outlining"
    OUTLINE_READY = "outline_ready"
    WRITING = "writing"
    REVIEWING = "reviewing"
    COMPLETED = "completed"


class ChapterStatus(str, Enum):
    PENDING = "pending"
    WRITING = "writing"
    DRAFT = "draft"
    FEEDBACK = "feedback"
    REFINING = "refining"
    PUBLISHED = "published"


class BookProject(Base):
    """Main book project model."""
    __tablename__ = "book_projects"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=True)
    theme = Column(Text, nullable=False)
    genre = Column(String(100), nullable=True)
    target_audience = Column(String(200), nullable=True)
    writing_style = Column(String(100), default="narrative")
    tone = Column(String(100), default="neutral")
    num_chapters = Column(Integer, default=10)
    chapter_word_count = Column(Integer, default=3000)
    status = Column(String(50), default=ProjectStatus.DRAFT)
    
    # LLM settings
    llm_provider = Column(String(50), default="openai")
    llm_model = Column(String(100), default="gpt-4o")
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    outline = relationship("BookOutline", back_populates="project", uselist=False, cascade="all, delete-orphan")
    chapters = relationship("Chapter", back_populates="project", cascade="all, delete-orphan")
    citations = relationship("Citation", back_populates="project", cascade="all, delete-orphan")


class BookOutline(Base):
    """Book outline with table of contents."""
    __tablename__ = "book_outlines"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    
    # Outline content
    book_title = Column(String(500), nullable=True)
    abstract = Column(Text, nullable=True)
    table_of_contents = Column(JSON, nullable=True)  # List of chapter info dicts
    
    # Status
    is_approved = Column(Boolean, default=False)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    project = relationship("BookProject", back_populates="outline")


class Chapter(Base):
    """Individual chapter content."""
    __tablename__ = "chapters"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    
    # Chapter info
    chapter_number = Column(Integer, nullable=False)
    title = Column(String(500), nullable=True)
    abstract = Column(Text, nullable=True)
    target_word_count = Column(Integer, default=3000)
    
    # Content
    content = Column(Text, nullable=True)
    word_count = Column(Integer, default=0)
    
    # Version tracking
    version = Column(Integer, default=1)
    previous_versions = Column(JSON, nullable=True)  # List of previous content versions
    
    # Status
    status = Column(String(50), default=ChapterStatus.PENDING)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    project = relationship("BookProject", back_populates="chapters")
    feedbacks = relationship("Feedback", back_populates="chapter", cascade="all, delete-orphan")


class Feedback(Base):
    """User feedback on chapters."""
    __tablename__ = "feedbacks"

    id = Column(Integer, primary_key=True, index=True)
    chapter_id = Column(Integer, ForeignKey("chapters.id"), nullable=False)
    
    # Feedback content
    content = Column(Text, nullable=False)
    is_processed = Column(Boolean, default=False)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    chapter = relationship("Chapter", back_populates="feedbacks")


class Citation(Base):
    """References and citations collected during research."""
    __tablename__ = "citations"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    
    # Citation info
    source_url = Column(String(2000), nullable=True)
    source_title = Column(String(500), nullable=True)
    source_author = Column(String(200), nullable=True)
    content_snippet = Column(Text, nullable=True)
    chapter_number = Column(Integer, nullable=True)  # Which chapter it's used in
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    project = relationship("BookProject", back_populates="citations")


class APIKey(Base):
    """Stored API keys for LLM providers (encrypted)."""
    __tablename__ = "api_keys"

    id = Column(Integer, primary_key=True, index=True)
    provider = Column(String(50), unique=True, nullable=False)  # openai, google, anthropic, xai
    encrypted_key = Column(Text, nullable=False)
    default_model = Column(String(100), nullable=True)  # User's preferred model for this provider
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
