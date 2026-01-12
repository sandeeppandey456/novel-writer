"""
Book Team - Orchestrates all agents for book writing.
"""
import logging
import asyncio
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.models import BookProject, BookOutline, Chapter, Citation, Feedback, ProjectStatus, ChapterStatus
from app.agents.model_manager import ModelManager
from app.agents.outline_agent import generate_outline
from app.agents.writer_agent import write_chapter_content
from app.agents.editor_agent import refine_chapter_with_feedback

logger = logging.getLogger(__name__)


def get_db_session() -> Session:
    """Get a new database session."""
    return SessionLocal()


async def _generate_book_outline_async(project_id: int):
    """
    Background task to generate book outline.
    
    Args:
        project_id: ID of the book project
    """
    logger.info(f"📚 [BookTeam] ============================================")
    logger.info(f"📚 [BookTeam] OUTLINE GENERATION TASK STARTED")
    logger.info(f"📚 [BookTeam] Project ID: {project_id}")
    logger.info(f"📚 [BookTeam] ============================================")
    
    db = get_db_session()
    logger.info(f"📚 [BookTeam] Database session created")
    
    try:
        logger.info(f"📚 [BookTeam] Loading project from database...")
        project = db.query(BookProject).filter(BookProject.id == project_id).first()
        if not project:
            logger.error(f"📚 [BookTeam] ❌ Project {project_id} not found!")
            return
        
        logger.info(f"📚 [BookTeam] ✅ Project loaded: '{project.theme[:50]}...'")
        logger.info(f"📚 [BookTeam] Provider: {project.llm_provider}")
        logger.info(f"📚 [BookTeam] Model: {project.llm_model}")
        logger.info(f"📚 [BookTeam] Genre: {project.genre}")
        logger.info(f"📚 [BookTeam] Chapters: {project.num_chapters}")
        
        # Get model manager
        logger.info(f"📚 [BookTeam] Initializing ModelManager...")
        model_manager = ModelManager(db)
        
        logger.info(f"📚 [BookTeam] Getting model instance...")
        model = model_manager.get_model(project.llm_provider, project.llm_model)
        logger.info(f"📚 [BookTeam] ✅ Model instance created")
        
        # Prepare project info
        project_info = {
            "theme": project.theme,
            "genre": project.genre,
            "target_audience": project.target_audience,
            "writing_style": project.writing_style,
            "tone": project.tone,
            "num_chapters": project.num_chapters,
            "chapter_word_count": project.chapter_word_count
        }
        
        # Generate outline
        logger.info(f"📚 [BookTeam] Calling OutlineAgent.generate_outline()...")
        outline_data = await generate_outline(model, project_info)
        logger.info(f"📚 [BookTeam] ✅ Outline generation complete")
        
        # Check if outline already exists
        logger.info(f"📚 [BookTeam] Checking for existing outline...")
        existing_outline = db.query(BookOutline).filter(
            BookOutline.project_id == project_id
        ).first()
        
        if existing_outline:
            logger.info(f"📚 [BookTeam] Updating existing outline...")
            existing_outline.book_title = outline_data.get("book_title")
            existing_outline.abstract = outline_data.get("abstract")
            existing_outline.table_of_contents = outline_data.get("table_of_contents")
            existing_outline.is_approved = False
        else:
            logger.info(f"📚 [BookTeam] Creating new outline...")
            new_outline = BookOutline(
                project_id=project_id,
                book_title=outline_data.get("book_title"),
                abstract=outline_data.get("abstract"),
                table_of_contents=outline_data.get("table_of_contents"),
                is_approved=False
            )
            db.add(new_outline)
        
        # Update project status
        project.status = ProjectStatus.OUTLINE_READY
        if outline_data.get("book_title"):
            project.title = outline_data["book_title"]
            logger.info(f"📚 [BookTeam] Book title set: {outline_data['book_title']}")
        
        db.commit()
        logger.info(f"📚 [BookTeam] ✅ Database committed")
        logger.info(f"📚 [BookTeam] ============================================")
        logger.info(f"📚 [BookTeam] OUTLINE GENERATION COMPLETE!")
        logger.info(f"📚 [BookTeam] ============================================")
        
    except Exception as e:
        logger.error(f"📚 [BookTeam] ❌ Outline generation failed: {e}")
        logger.exception(f"📚 [BookTeam] Full exception:")
        project = db.query(BookProject).filter(BookProject.id == project_id).first()
        if project:
            project.status = ProjectStatus.DRAFT
            db.commit()
    finally:
        db.close()
        logger.info(f"📚 [BookTeam] Database session closed")


async def _write_chapter_async(project_id: int, chapter_num: int):
    """
    Background task to write a chapter.
    
    Args:
        project_id: ID of the book project
        chapter_num: Chapter number to write
    """
    logger.info(f"📚 [BookTeam] ============================================")
    logger.info(f"📚 [BookTeam] CHAPTER WRITING TASK STARTED")
    logger.info(f"📚 [BookTeam] Project ID: {project_id}, Chapter: {chapter_num}")
    logger.info(f"📚 [BookTeam] ============================================")
    
    db = get_db_session()
    logger.info(f"📚 [BookTeam] Database session created")
    
    try:
        logger.info(f"📚 [BookTeam] Loading project and chapter from database...")
        project = db.query(BookProject).filter(BookProject.id == project_id).first()
        chapter = db.query(Chapter).filter(
            Chapter.project_id == project_id,
            Chapter.chapter_number == chapter_num
        ).first()
        
        if not project or not chapter:
            logger.error(f"📚 [BookTeam] ❌ Project or chapter not found: {project_id}/{chapter_num}")
            return
        
        logger.info(f"📚 [BookTeam] ✅ Project loaded: {project.title}")
        logger.info(f"📚 [BookTeam] ✅ Chapter loaded: {chapter.title}")
        logger.info(f"📚 [BookTeam] Provider: {project.llm_provider}")
        logger.info(f"📚 [BookTeam] Model: {project.llm_model}")
        
        # Get model
        logger.info(f"📚 [BookTeam] Initializing ModelManager...")
        model_manager = ModelManager(db)
        model = model_manager.get_model(project.llm_provider, project.llm_model)
        logger.info(f"📚 [BookTeam] ✅ Model instance created")
        
        # Get outline for context
        logger.info(f"📚 [BookTeam] Loading outline for context...")
        outline = db.query(BookOutline).filter(
            BookOutline.project_id == project_id
        ).first()
        
        # Prepare book info
        book_info = {
            "title": project.title or outline.book_title if outline else "Untitled",
            "theme": project.theme,
            "genre": project.genre,
            "writing_style": project.writing_style,
            "tone": project.tone
        }
        
        # Prepare chapter info
        chapter_info = {
            "chapter_number": chapter.chapter_number,
            "title": chapter.title,
            "abstract": chapter.abstract,
            "target_word_count": chapter.target_word_count
        }
        
        # Get summary of previous chapters for continuity
        logger.info(f"📚 [BookTeam] Loading previous chapters for continuity...")
        previous_chapters = db.query(Chapter).filter(
            Chapter.project_id == project_id,
            Chapter.chapter_number < chapter_num,
            Chapter.content.isnot(None)
        ).order_by(Chapter.chapter_number).all()
        
        previous_summary = ""
        if previous_chapters:
            logger.info(f"📚 [BookTeam] Found {len(previous_chapters)} previous chapters")
            summaries = []
            for prev_ch in previous_chapters:
                # Take first 500 chars as summary
                preview = prev_ch.content[:500] + "..." if prev_ch.content and len(prev_ch.content) > 500 else prev_ch.content
                summaries.append(f"Chapter {prev_ch.chapter_number} ({prev_ch.title}): {preview}")
            previous_summary = "\n\n".join(summaries[-3:])  # Last 3 chapters
        else:
            logger.info(f"📚 [BookTeam] No previous chapters found")
        
        # Write the chapter
        logger.info(f"📚 [BookTeam] Calling WriterAgent.write_chapter_content()...")
        result = await write_chapter_content(
            model,
            book_info,
            chapter_info,
            previous_summary
        )
        
        if result["success"]:
            logger.info(f"📚 [BookTeam] ✅ Chapter content received!")
            logger.info(f"📚 [BookTeam] Word count: {result['word_count']}")
            
            # Store previous version if exists
            if chapter.content:
                logger.info(f"📚 [BookTeam] Saving previous version...")
                previous_versions = chapter.previous_versions or []
                previous_versions.append({
                    "version": chapter.version,
                    "content": chapter.content,
                    "word_count": chapter.word_count
                })
                chapter.previous_versions = previous_versions
                chapter.version += 1
            
            chapter.content = result["content"]
            chapter.word_count = result["word_count"]
            chapter.status = ChapterStatus.DRAFT
            
            # Save citations
            citations_count = len(result.get("citations", []))
            if citations_count > 0:
                logger.info(f"📚 [BookTeam] Saving {citations_count} citations...")
            for citation_data in result.get("citations", []):
                new_citation = Citation(
                    project_id=project_id,
                    source_url=citation_data.get("source_url"),
                    source_title=citation_data.get("source_title"),
                    content_snippet=citation_data.get("content_snippet"),
                    chapter_number=chapter_num
                )
                db.add(new_citation)
            
            db.commit()
            logger.info(f"📚 [BookTeam] ✅ Database committed")
            logger.info(f"📚 [BookTeam] ============================================")
            logger.info(f"📚 [BookTeam] CHAPTER {chapter_num} WRITING COMPLETE!")
            logger.info(f"📚 [BookTeam] Words: {result['word_count']}")
            logger.info(f"📚 [BookTeam] ============================================")
        else:
            logger.error(f"📚 [BookTeam] ❌ Chapter {chapter_num} writing failed")
            chapter.status = ChapterStatus.PENDING
            db.commit()
            
    except Exception as e:
        logger.error(f"📚 [BookTeam] ❌ Chapter writing failed: {e}")
        logger.exception(f"📚 [BookTeam] Full exception:")
        chapter = db.query(Chapter).filter(
            Chapter.project_id == project_id,
            Chapter.chapter_number == chapter_num
        ).first()
        if chapter:
            chapter.status = ChapterStatus.PENDING
            db.commit()
    finally:
        db.close()
        logger.info(f"📚 [BookTeam] Database session closed")


async def _refine_chapter_async(project_id: int, chapter_num: int):
    """
    Background task to refine a chapter based on feedback.
    
    Args:
        project_id: ID of the book project
        chapter_num: Chapter number to refine
    """
    logger.info(f"📚 [BookTeam] ============================================")
    logger.info(f"📚 [BookTeam] CHAPTER REFINEMENT TASK STARTED")
    logger.info(f"📚 [BookTeam] Project ID: {project_id}, Chapter: {chapter_num}")
    logger.info(f"📚 [BookTeam] ============================================")
    
    db = get_db_session()
    logger.info(f"📚 [BookTeam] Database session created")
    
    try:
        logger.info(f"📚 [BookTeam] Loading project and chapter from database...")
        project = db.query(BookProject).filter(BookProject.id == project_id).first()
        chapter = db.query(Chapter).filter(
            Chapter.project_id == project_id,
            Chapter.chapter_number == chapter_num
        ).first()
        
        if not project or not chapter:
            logger.error(f"📚 [BookTeam] ❌ Project or chapter not found: {project_id}/{chapter_num}")
            return
        
        logger.info(f"📚 [BookTeam] ✅ Project loaded: {project.title}")
        logger.info(f"📚 [BookTeam] ✅ Chapter loaded: {chapter.title}")
        
        # Get unprocessed feedback
        logger.info(f"📚 [BookTeam] Loading unprocessed feedback...")
        feedbacks = db.query(Feedback).filter(
            Feedback.chapter_id == chapter.id,
            Feedback.is_processed == False
        ).all()
        
        if not feedbacks:
            logger.info(f"📚 [BookTeam] No unprocessed feedback for chapter {chapter_num}")
            chapter.status = ChapterStatus.DRAFT
            db.commit()
            return
        
        logger.info(f"📚 [BookTeam] Found {len(feedbacks)} feedback items to process")
        for i, fb in enumerate(feedbacks, 1):
            logger.info(f"📚 [BookTeam] Feedback {i}: {fb.content[:80]}...")
        
        # Get model
        logger.info(f"📚 [BookTeam] Initializing ModelManager...")
        model_manager = ModelManager(db)
        model = model_manager.get_model(project.llm_provider, project.llm_model)
        logger.info(f"📚 [BookTeam] ✅ Model instance created")
        
        # Prepare info
        book_info = {
            "title": project.title,
            "genre": project.genre,
            "writing_style": project.writing_style,
            "tone": project.tone
        }
        
        chapter_info = {
            "chapter_number": chapter.chapter_number,
            "title": chapter.title
        }
        
        feedback_items = [fb.content for fb in feedbacks]
        
        # Refine the chapter
        logger.info(f"📚 [BookTeam] Calling EditorAgent.refine_chapter_with_feedback()...")
        result = await refine_chapter_with_feedback(
            model,
            chapter.content,
            chapter_info,
            feedback_items,
            book_info
        )
        
        if result["success"]:
            logger.info(f"📚 [BookTeam] ✅ Refinement complete!")
            logger.info(f"📚 [BookTeam] New word count: {result['word_count']}")
            
            # Store previous version
            logger.info(f"📚 [BookTeam] Saving previous version...")
            previous_versions = chapter.previous_versions or []
            previous_versions.append({
                "version": chapter.version,
                "content": chapter.content,
                "word_count": chapter.word_count
            })
            chapter.previous_versions = previous_versions
            chapter.version += 1
            
            chapter.content = result["content"]
            chapter.word_count = result["word_count"]
            chapter.status = ChapterStatus.DRAFT
            
            # Mark feedback as processed
            logger.info(f"📚 [BookTeam] Marking {len(feedbacks)} feedback items as processed...")
            for fb in feedbacks:
                fb.is_processed = True
            
            db.commit()
            logger.info(f"📚 [BookTeam] ✅ Database committed")
            logger.info(f"📚 [BookTeam] ============================================")
            logger.info(f"📚 [BookTeam] CHAPTER {chapter_num} REFINEMENT COMPLETE!")
            logger.info(f"📚 [BookTeam] ============================================")
        else:
            logger.error(f"📚 [BookTeam] ❌ Chapter {chapter_num} refinement failed")
            chapter.status = ChapterStatus.FEEDBACK
            db.commit()
            
    except Exception as e:
        logger.error(f"📚 [BookTeam] ❌ Chapter refinement failed: {e}")
        logger.exception(f"📚 [BookTeam] Full exception:")
    finally:
        db.close()
        logger.info(f"📚 [BookTeam] Database session closed")


# Sync wrappers for background tasks
def generate_book_outline(project_id: int):
    """Sync wrapper for outline generation."""
    logger.info(f"📚 [BookTeam] === SYNC WRAPPER: generate_book_outline (project_id={project_id}) ===")
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        loop.run_until_complete(_generate_book_outline_async(project_id))
    finally:
        loop.close()
        logger.info(f"📚 [BookTeam] === SYNC WRAPPER COMPLETE ===")


def write_chapter(project_id: int, chapter_num: int):
    """Sync wrapper for chapter writing."""
    logger.info(f"📚 [BookTeam] === SYNC WRAPPER: write_chapter (project_id={project_id}, chapter={chapter_num}) ===")
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        loop.run_until_complete(_write_chapter_async(project_id, chapter_num))
    finally:
        loop.close()
        logger.info(f"📚 [BookTeam] === SYNC WRAPPER COMPLETE ===")


def refine_chapter(project_id: int, chapter_num: int):
    """Sync wrapper for chapter refinement."""
    logger.info(f"📚 [BookTeam] === SYNC WRAPPER: refine_chapter (project_id={project_id}, chapter={chapter_num}) ===")
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        loop.run_until_complete(_refine_chapter_async(project_id, chapter_num))
    finally:
        loop.close()
        logger.info(f"📚 [BookTeam] === SYNC WRAPPER COMPLETE ===")
