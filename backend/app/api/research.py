"""
Research Notes API - Manage research notes for projects.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import ResearchNote, BookProject
from app.models.schemas import (
    ResearchNoteCreate, ResearchNoteUpdate, ResearchNoteResponse
)

router = APIRouter()


@router.get("/{project_id}/research", response_model=List[ResearchNoteResponse])
def list_research_notes(
    project_id: int,
    category: str = None,
    tag: str = None,
    db: Session = Depends(get_db)
):
    """List all research notes, optionally filtered."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    query = db.query(ResearchNote).filter(ResearchNote.project_id == project_id)
    
    if category:
        query = query.filter(ResearchNote.category == category)
    
    # Note: JSON array filtering is database-specific, this is a simplified version
    notes = query.order_by(ResearchNote.created_at.desc()).all()
    
    # Filter by tag in Python if needed
    if tag:
        notes = [n for n in notes if n.tags and tag in n.tags]
    
    return notes


@router.post("/{project_id}/research", response_model=ResearchNoteResponse)
def create_research_note(project_id: int, note: ResearchNoteCreate, db: Session = Depends(get_db)):
    """Create a new research note."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db_note = ResearchNote(
        project_id=project_id,
        **note.model_dump()
    )
    db.add(db_note)
    db.commit()
    db.refresh(db_note)
    return db_note


@router.get("/{project_id}/research/{note_id}", response_model=ResearchNoteResponse)
def get_research_note(project_id: int, note_id: int, db: Session = Depends(get_db)):
    """Get a specific research note."""
    note = db.query(ResearchNote).filter(
        ResearchNote.id == note_id,
        ResearchNote.project_id == project_id
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Research note not found")
    return note


@router.put("/{project_id}/research/{note_id}", response_model=ResearchNoteResponse)
def update_research_note(
    project_id: int,
    note_id: int,
    note_update: ResearchNoteUpdate,
    db: Session = Depends(get_db)
):
    """Update a research note."""
    note = db.query(ResearchNote).filter(
        ResearchNote.id == note_id,
        ResearchNote.project_id == project_id
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Research note not found")
    
    update_data = note_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(note, key, value)
    
    db.commit()
    db.refresh(note)
    return note


@router.delete("/{project_id}/research/{note_id}")
def delete_research_note(project_id: int, note_id: int, db: Session = Depends(get_db)):
    """Delete a research note."""
    note = db.query(ResearchNote).filter(
        ResearchNote.id == note_id,
        ResearchNote.project_id == project_id
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Research note not found")
    
    db.delete(note)
    db.commit()
    return {"message": "Research note deleted successfully"}


@router.get("/{project_id}/research/by-chapter/{chapter_num}", response_model=List[ResearchNoteResponse])
def get_notes_for_chapter(project_id: int, chapter_num: int, db: Session = Depends(get_db)):
    """Get all research notes related to a specific chapter."""
    notes = db.query(ResearchNote).filter(
        ResearchNote.project_id == project_id
    ).all()
    
    # Filter by chapter reference
    return [n for n in notes if n.related_chapters and chapter_num in n.related_chapters]


@router.get("/{project_id}/research/by-character/{character_id}", response_model=List[ResearchNoteResponse])
def get_notes_for_character(project_id: int, character_id: int, db: Session = Depends(get_db)):
    """Get all research notes related to a specific character."""
    notes = db.query(ResearchNote).filter(
        ResearchNote.project_id == project_id
    ).all()
    
    # Filter by character reference
    return [n for n in notes if n.related_characters and character_id in n.related_characters]
