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
    provider = Column(String(50), unique=True, nullable=False)  # openai, google, anthropic, xai, nvidia
    encrypted_key = Column(Text, nullable=False)
    default_model = Column(String(100), nullable=True)  # User's preferred model for this provider
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# ============ Character Management ============

class Character(Base):
    """Character profiles for the novel."""
    __tablename__ = "characters"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    
    # Basic Info
    name = Column(String(200), nullable=False)
    role = Column(String(100), nullable=True)  # protagonist, antagonist, supporting, minor
    age = Column(String(50), nullable=True)
    gender = Column(String(50), nullable=True)
    occupation = Column(String(200), nullable=True)
    
    # Appearance
    physical_description = Column(Text, nullable=True)
    image_url = Column(String(500), nullable=True)  # Optional character image
    
    # Personality & Background
    personality_traits = Column(JSON, nullable=True)  # List of traits
    backstory = Column(Text, nullable=True)
    motivations = Column(Text, nullable=True)
    goals = Column(Text, nullable=True)
    fears = Column(Text, nullable=True)
    strengths = Column(JSON, nullable=True)  # List
    weaknesses = Column(JSON, nullable=True)  # List
    
    # Story Arc
    arc_description = Column(Text, nullable=True)
    first_appearance = Column(Integer, nullable=True)  # Chapter number
    
    # Voice/Dialogue
    speech_patterns = Column(Text, nullable=True)
    catchphrases = Column(JSON, nullable=True)  # List
    
    # Notes
    notes = Column(Text, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    project = relationship("BookProject", backref="characters")


class CharacterRelationship(Base):
    """Relationships between characters."""
    __tablename__ = "character_relationships"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    character_id = Column(Integer, ForeignKey("characters.id"), nullable=False)
    related_character_id = Column(Integer, ForeignKey("characters.id"), nullable=False)
    
    relationship_type = Column(String(100), nullable=False)  # family, friend, enemy, romantic, mentor, etc.
    description = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    character = relationship("Character", foreign_keys=[character_id], backref="relationships_from")
    related_character = relationship("Character", foreign_keys=[related_character_id], backref="relationships_to")


# ============ World Building ============

class WorldLocation(Base):
    """Locations/settings in the story world."""
    __tablename__ = "world_locations"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    
    name = Column(String(200), nullable=False)
    location_type = Column(String(100), nullable=True)  # city, building, room, region, planet, etc.
    description = Column(Text, nullable=True)
    significance = Column(Text, nullable=True)  # Why it's important to the story
    atmosphere = Column(Text, nullable=True)  # Mood/feel of the location
    image_url = Column(String(500), nullable=True)
    
    # Hierarchy
    parent_location_id = Column(Integer, ForeignKey("world_locations.id"), nullable=True)
    
    # Story elements
    chapters_featured = Column(JSON, nullable=True)  # List of chapter numbers
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    project = relationship("BookProject", backref="locations")
    parent = relationship("WorldLocation", remote_side=[id], backref="sub_locations")


class WorldEvent(Base):
    """Timeline events in the story world."""
    __tablename__ = "world_events"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    event_type = Column(String(100), nullable=True)  # historical, plot_point, backstory, future
    
    # Timeline
    date_description = Column(String(200), nullable=True)  # "500 years ago", "Summer 1985", etc.
    timeline_order = Column(Integer, nullable=True)  # For sorting
    
    # Connections
    related_characters = Column(JSON, nullable=True)  # List of character IDs
    related_locations = Column(JSON, nullable=True)  # List of location IDs
    chapter_reference = Column(Integer, nullable=True)
    
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    project = relationship("BookProject", backref="events")


class WorldLore(Base):
    """Lore, rules, and glossary for the story world."""
    __tablename__ = "world_lore"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    
    title = Column(String(200), nullable=False)
    category = Column(String(100), nullable=True)  # magic_system, technology, culture, language, organization
    content = Column(Text, nullable=True)
    
    # For glossary entries
    term = Column(String(200), nullable=True)
    definition = Column(Text, nullable=True)
    
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    project = relationship("BookProject", backref="lore_entries")


# ============ Writing Analytics ============

class WritingSession(Base):
    """Track writing sessions for analytics."""
    __tablename__ = "writing_sessions"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    
    # Session info
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=True)
    duration_minutes = Column(Integer, nullable=True)
    
    # Metrics
    words_written = Column(Integer, default=0)
    chapters_worked_on = Column(JSON, nullable=True)  # List of chapter numbers
    
    # Context
    session_type = Column(String(50), nullable=True)  # writing, editing, outlining, research
    notes = Column(Text, nullable=True)
    
    # Relationships
    project = relationship("BookProject", backref="writing_sessions")


class WritingGoal(Base):
    """Writing goals and targets."""
    __tablename__ = "writing_goals"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    
    goal_type = Column(String(50), nullable=False)  # daily, weekly, monthly, total
    target_words = Column(Integer, nullable=False)
    current_words = Column(Integer, default=0)
    
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    project = relationship("BookProject", backref="writing_goals")


# ============ Research Notes ============

class ResearchNote(Base):
    """Research notes linked to projects."""
    __tablename__ = "research_notes"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("book_projects.id"), nullable=False)
    
    title = Column(String(300), nullable=False)
    content = Column(Text, nullable=True)
    source_url = Column(String(2000), nullable=True)
    source_title = Column(String(500), nullable=True)
    
    # Organization
    category = Column(String(100), nullable=True)
    tags = Column(JSON, nullable=True)  # List of tags
    
    # Connections
    related_chapters = Column(JSON, nullable=True)  # List of chapter numbers
    related_characters = Column(JSON, nullable=True)  # List of character IDs
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    project = relationship("BookProject", backref="research_notes")
