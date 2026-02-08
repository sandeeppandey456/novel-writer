"""
Writing Analytics API - Track writing sessions, goals, and statistics.
"""
from typing import List
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import get_db
from app.models.models import WritingSession, WritingGoal, Chapter, BookProject
from app.models.schemas import (
    WritingSessionCreate, WritingSessionResponse,
    WritingGoalCreate, WritingGoalUpdate, WritingGoalResponse,
    WritingAnalyticsResponse
)

router = APIRouter()


# ============ Writing Sessions ============

@router.get("/{project_id}/sessions", response_model=List[WritingSessionResponse])
def list_sessions(project_id: int, limit: int = 50, db: Session = Depends(get_db)):
    """List recent writing sessions."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    sessions = db.query(WritingSession).filter(
        WritingSession.project_id == project_id
    ).order_by(WritingSession.start_time.desc()).limit(limit).all()
    return sessions


@router.post("/{project_id}/sessions", response_model=WritingSessionResponse)
def create_session(project_id: int, session: WritingSessionCreate, db: Session = Depends(get_db)):
    """Log a writing session."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db_session = WritingSession(
        project_id=project_id,
        **session.model_dump()
    )
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    
    # Update writing goals if applicable
    _update_goals_for_session(db, project_id, session.words_written)
    
    return db_session


@router.post("/{project_id}/sessions/start", response_model=WritingSessionResponse)
def start_session(project_id: int, session_type: str = "writing", db: Session = Depends(get_db)):
    """Start a new writing session (will be ended later)."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db_session = WritingSession(
        project_id=project_id,
        start_time=datetime.utcnow(),
        session_type=session_type
    )
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    return db_session


@router.post("/{project_id}/sessions/{session_id}/end", response_model=WritingSessionResponse)
def end_session(
    project_id: int,
    session_id: int,
    words_written: int = 0,
    chapters_worked_on: List[int] = None,
    notes: str = None,
    db: Session = Depends(get_db)
):
    """End an active writing session."""
    session = db.query(WritingSession).filter(
        WritingSession.id == session_id,
        WritingSession.project_id == project_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session.end_time = datetime.utcnow()
    session.duration_minutes = int((session.end_time - session.start_time).total_seconds() / 60)
    session.words_written = words_written
    session.chapters_worked_on = chapters_worked_on
    session.notes = notes
    
    db.commit()
    db.refresh(session)
    
    # Update writing goals
    _update_goals_for_session(db, project_id, words_written)
    
    return session


# ============ Writing Goals ============

@router.get("/{project_id}/goals", response_model=List[WritingGoalResponse])
def list_goals(project_id: int, active_only: bool = True, db: Session = Depends(get_db)):
    """List writing goals."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    query = db.query(WritingGoal).filter(WritingGoal.project_id == project_id)
    if active_only:
        query = query.filter(WritingGoal.is_completed == False)
    
    return query.all()


@router.post("/{project_id}/goals", response_model=WritingGoalResponse)
def create_goal(project_id: int, goal: WritingGoalCreate, db: Session = Depends(get_db)):
    """Create a new writing goal."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db_goal = WritingGoal(
        project_id=project_id,
        **goal.model_dump()
    )
    db.add(db_goal)
    db.commit()
    db.refresh(db_goal)
    return db_goal


@router.put("/{project_id}/goals/{goal_id}", response_model=WritingGoalResponse)
def update_goal(project_id: int, goal_id: int, goal_update: WritingGoalUpdate, db: Session = Depends(get_db)):
    """Update a writing goal."""
    goal = db.query(WritingGoal).filter(
        WritingGoal.id == goal_id,
        WritingGoal.project_id == project_id
    ).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    update_data = goal_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(goal, key, value)
    
    # Check if goal is completed
    if goal.current_words >= goal.target_words and not goal.is_completed:
        goal.is_completed = True
        goal.completed_at = datetime.utcnow()
    
    db.commit()
    db.refresh(goal)
    return goal


@router.delete("/{project_id}/goals/{goal_id}")
def delete_goal(project_id: int, goal_id: int, db: Session = Depends(get_db)):
    """Delete a writing goal."""
    goal = db.query(WritingGoal).filter(
        WritingGoal.id == goal_id,
        WritingGoal.project_id == project_id
    ).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    db.delete(goal)
    db.commit()
    return {"message": "Goal deleted successfully"}


# ============ Analytics Dashboard ============

@router.get("/{project_id}/analytics", response_model=WritingAnalyticsResponse)
def get_analytics(project_id: int, db: Session = Depends(get_db)):
    """Get comprehensive writing analytics for a project."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Calculate totals
    chapters = db.query(Chapter).filter(Chapter.project_id == project_id).all()
    total_words = sum(c.word_count for c in chapters)
    total_chapters = len(chapters)
    completed_chapters = len([c for c in chapters if c.status == "published"])
    
    # Session stats
    sessions = db.query(WritingSession).filter(WritingSession.project_id == project_id).all()
    total_sessions = len(sessions)
    total_writing_time = sum(s.duration_minutes or 0 for s in sessions)
    avg_words = total_words / total_sessions if total_sessions > 0 else 0
    
    # Time-based stats
    today = datetime.utcnow().date()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)
    
    words_today = sum(
        s.words_written for s in sessions
        if s.start_time.date() == today
    )
    words_this_week = sum(
        s.words_written for s in sessions
        if s.start_time.date() >= week_start
    )
    words_this_month = sum(
        s.words_written for s in sessions
        if s.start_time.date() >= month_start
    )
    
    # Daily word counts (last 30 days)
    daily_counts = {}
    for i in range(30):
        day = today - timedelta(days=i)
        count = sum(
            s.words_written for s in sessions
            if s.start_time.date() == day
        )
        if count > 0:
            daily_counts[day.isoformat()] = count
    
    # Calculate streaks
    current_streak, longest_streak = _calculate_streaks(sessions)
    
    return WritingAnalyticsResponse(
        total_words=total_words,
        total_chapters=total_chapters,
        completed_chapters=completed_chapters,
        total_sessions=total_sessions,
        total_writing_time_minutes=total_writing_time,
        average_words_per_session=round(avg_words, 1),
        current_streak_days=current_streak,
        longest_streak_days=longest_streak,
        words_today=words_today,
        words_this_week=words_this_week,
        words_this_month=words_this_month,
        daily_word_counts=daily_counts
    )


def _update_goals_for_session(db: Session, project_id: int, words_written: int):
    """Update active goals when new words are written."""
    active_goals = db.query(WritingGoal).filter(
        WritingGoal.project_id == project_id,
        WritingGoal.is_completed == False
    ).all()
    
    for goal in active_goals:
        goal.current_words += words_written
        if goal.current_words >= goal.target_words:
            goal.is_completed = True
            goal.completed_at = datetime.utcnow()
    
    db.commit()


def _calculate_streaks(sessions: List[WritingSession]) -> tuple:
    """Calculate current and longest writing streaks."""
    if not sessions:
        return 0, 0
    
    # Get unique days with writing activity
    writing_days = sorted(set(s.start_time.date() for s in sessions), reverse=True)
    
    if not writing_days:
        return 0, 0
    
    today = datetime.utcnow().date()
    current_streak = 0
    longest_streak = 0
    temp_streak = 0
    
    # Calculate current streak (must include today or yesterday)
    if writing_days[0] == today or writing_days[0] == today - timedelta(days=1):
        current_streak = 1
        prev_day = writing_days[0]
        for day in writing_days[1:]:
            if prev_day - day == timedelta(days=1):
                current_streak += 1
                prev_day = day
            else:
                break
    
    # Calculate longest streak
    prev_day = None
    for day in sorted(writing_days):
        if prev_day is None or day - prev_day == timedelta(days=1):
            temp_streak += 1
        else:
            longest_streak = max(longest_streak, temp_streak)
            temp_streak = 1
        prev_day = day
    longest_streak = max(longest_streak, temp_streak)
    
    return current_streak, longest_streak
