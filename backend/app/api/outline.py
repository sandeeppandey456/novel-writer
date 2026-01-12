import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import BookProject, BookOutline, Chapter, ProjectStatus, ChapterStatus
from app.models.schemas import OutlineResponse, OutlineUpdate
from app.agents.book_team import generate_book_outline

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/{project_id}/generate-outline")
async def generate_outline(
    project_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Generate book outline using AI agents."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Update project status
    project.status = ProjectStatus.OUTLINING
    db.commit()
    
    # Run outline generation in background
    background_tasks.add_task(generate_book_outline, project_id)
    
    return {
        "message": "Outline generation started",
        "project_id": project_id,
        "status": "outlining"
    }


@router.get("/{project_id}/outline", response_model=Optional[OutlineResponse])
def get_outline(project_id: int, db: Session = Depends(get_db)):
    """Get the current outline for a project."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    outline = db.query(BookOutline).filter(BookOutline.project_id == project_id).first()
    if not outline:
        return None
    
    return outline


@router.put("/{project_id}/outline", response_model=OutlineResponse)
def update_outline(
    project_id: int,
    outline_update: OutlineUpdate,
    db: Session = Depends(get_db)
):
    """Update the outline (user modifications)."""
    outline = db.query(BookOutline).filter(BookOutline.project_id == project_id).first()
    if not outline:
        raise HTTPException(status_code=404, detail="Outline not found")
    
    update_data = outline_update.model_dump(exclude_unset=True)
    
    # Handle table_of_contents specially since it needs JSON conversion
    if 'table_of_contents' in update_data and update_data['table_of_contents']:
        update_data['table_of_contents'] = [
            chapter.model_dump() if hasattr(chapter, 'model_dump') else chapter
            for chapter in update_data['table_of_contents']
        ]
    
    for key, value in update_data.items():
        setattr(outline, key, value)
    
    db.commit()
    db.refresh(outline)
    return outline


@router.post("/{project_id}/outline/approve")
def approve_outline(project_id: int, db: Session = Depends(get_db)):
    """Approve the outline and prepare for writing."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    outline = db.query(BookOutline).filter(BookOutline.project_id == project_id).first()
    if not outline:
        raise HTTPException(status_code=404, detail="Outline not found")
    
    # Mark outline as approved
    outline.is_approved = True
    
    # Create chapter records from the outline
    if outline.table_of_contents:
        for chapter_info in outline.table_of_contents:
            existing_chapter = db.query(Chapter).filter(
                Chapter.project_id == project_id,
                Chapter.chapter_number == chapter_info.get('chapter_number')
            ).first()
            
            if not existing_chapter:
                new_chapter = Chapter(
                    project_id=project_id,
                    chapter_number=chapter_info.get('chapter_number'),
                    title=chapter_info.get('title'),
                    abstract=chapter_info.get('abstract'),
                    target_word_count=chapter_info.get('target_word_count', project.chapter_word_count),
                    status=ChapterStatus.PENDING
                )
                db.add(new_chapter)
    
    # Update project status
    project.status = ProjectStatus.OUTLINE_READY
    if outline.book_title:
        project.title = outline.book_title
    
    db.commit()
    
    return {
        "message": "Outline approved and chapters created",
        "project_id": project_id,
        "chapters_created": len(outline.table_of_contents) if outline.table_of_contents else 0
    }
