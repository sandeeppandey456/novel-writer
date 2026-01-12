import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import BookProject, Chapter, Feedback, ProjectStatus, ChapterStatus
from app.models.schemas import ChapterResponse, FeedbackCreate, FeedbackResponse
from app.agents.book_team import write_chapter, refine_chapter

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/{project_id}/chapters", response_model=List[ChapterResponse])
def list_chapters(project_id: int, db: Session = Depends(get_db)):
    """List all chapters for a project."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    chapters = db.query(Chapter).filter(
        Chapter.project_id == project_id
    ).order_by(Chapter.chapter_number).all()
    
    return chapters


@router.get("/{project_id}/chapters/{chapter_num}", response_model=ChapterResponse)
def get_chapter(project_id: int, chapter_num: int, db: Session = Depends(get_db)):
    """Get a specific chapter."""
    chapter = db.query(Chapter).filter(
        Chapter.project_id == project_id,
        Chapter.chapter_number == chapter_num
    ).first()
    
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")
    
    return chapter


@router.post("/{project_id}/chapters/{chapter_num}/generate")
async def generate_chapter(
    project_id: int,
    chapter_num: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Generate a chapter using AI writer agent."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    chapter = db.query(Chapter).filter(
        Chapter.project_id == project_id,
        Chapter.chapter_number == chapter_num
    ).first()
    
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")
    
    # Update status
    chapter.status = ChapterStatus.WRITING
    project.status = ProjectStatus.WRITING
    db.commit()
    
    # Run chapter writing in background
    background_tasks.add_task(write_chapter, project_id, chapter_num)
    
    return {
        "message": f"Writing chapter {chapter_num}",
        "project_id": project_id,
        "chapter_number": chapter_num,
        "status": "writing"
    }


@router.post("/{project_id}/chapters/generate-all")
async def generate_all_chapters(
    project_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Generate all pending chapters sequentially."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    pending_chapters = db.query(Chapter).filter(
        Chapter.project_id == project_id,
        Chapter.status == ChapterStatus.PENDING
    ).order_by(Chapter.chapter_number).all()
    
    if not pending_chapters:
        raise HTTPException(status_code=400, detail="No pending chapters to write")
    
    project.status = ProjectStatus.WRITING
    db.commit()
    
    # Queue all chapters for writing
    for chapter in pending_chapters:
        background_tasks.add_task(write_chapter, project_id, chapter.chapter_number)
    
    return {
        "message": f"Started writing {len(pending_chapters)} chapters",
        "project_id": project_id,
        "chapters_queued": [c.chapter_number for c in pending_chapters]
    }


@router.post("/{project_id}/chapters/{chapter_num}/feedback", response_model=FeedbackResponse)
def add_feedback(
    project_id: int,
    chapter_num: int,
    feedback: FeedbackCreate,
    db: Session = Depends(get_db)
):
    """Add feedback to a chapter."""
    chapter = db.query(Chapter).filter(
        Chapter.project_id == project_id,
        Chapter.chapter_number == chapter_num
    ).first()
    
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")
    
    new_feedback = Feedback(
        chapter_id=chapter.id,
        content=feedback.content
    )
    db.add(new_feedback)
    
    chapter.status = ChapterStatus.FEEDBACK
    db.commit()
    db.refresh(new_feedback)
    
    return new_feedback


@router.get("/{project_id}/chapters/{chapter_num}/feedback", response_model=List[FeedbackResponse])
def get_chapter_feedback(project_id: int, chapter_num: int, db: Session = Depends(get_db)):
    """Get all feedback for a chapter."""
    chapter = db.query(Chapter).filter(
        Chapter.project_id == project_id,
        Chapter.chapter_number == chapter_num
    ).first()
    
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")
    
    feedbacks = db.query(Feedback).filter(Feedback.chapter_id == chapter.id).all()
    return feedbacks


@router.post("/{project_id}/chapters/{chapter_num}/refine")
async def refine_chapter_content(
    project_id: int,
    chapter_num: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Refine chapter based on feedback using editor agent."""
    chapter = db.query(Chapter).filter(
        Chapter.project_id == project_id,
        Chapter.chapter_number == chapter_num
    ).first()
    
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")
    
    # Get unprocessed feedback
    unprocessed_feedback = db.query(Feedback).filter(
        Feedback.chapter_id == chapter.id,
        Feedback.is_processed == False
    ).all()
    
    if not unprocessed_feedback:
        raise HTTPException(status_code=400, detail="No unprocessed feedback to apply")
    
    chapter.status = ChapterStatus.REFINING
    db.commit()
    
    # Run refinement in background
    background_tasks.add_task(refine_chapter, project_id, chapter_num)
    
    return {
        "message": f"Refining chapter {chapter_num} with {len(unprocessed_feedback)} feedback items",
        "project_id": project_id,
        "chapter_number": chapter_num,
        "status": "refining"
    }


@router.post("/{project_id}/chapters/{chapter_num}/publish")
def publish_chapter(project_id: int, chapter_num: int, db: Session = Depends(get_db)):
    """Mark chapter as published/finalized."""
    chapter = db.query(Chapter).filter(
        Chapter.project_id == project_id,
        Chapter.chapter_number == chapter_num
    ).first()
    
    if not chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")
    
    chapter.status = ChapterStatus.PUBLISHED
    db.commit()
    
    # Check if all chapters are published
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    all_chapters = db.query(Chapter).filter(Chapter.project_id == project_id).all()
    all_published = all(c.status == ChapterStatus.PUBLISHED for c in all_chapters)
    
    if all_published:
        project.status = ProjectStatus.COMPLETED
        db.commit()
    
    return {
        "message": f"Chapter {chapter_num} published",
        "project_id": project_id,
        "chapter_number": chapter_num,
        "all_complete": all_published
    }
