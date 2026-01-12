import logging
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings
from app.models.models import BookProject, Chapter, Citation, ChapterStatus
from app.models.schemas import ExportRequest, ExportResponse
from app.export.latex_generator import generate_latex_book
from app.export.docx_generator import generate_docx_book

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/{project_id}/export", response_model=ExportResponse)
def export_book(project_id: int, export_req: ExportRequest, db: Session = Depends(get_db)):
    """Export the book to specified format."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get all chapters
    chapters = db.query(Chapter).filter(
        Chapter.project_id == project_id
    ).order_by(Chapter.chapter_number).all()
    
    if not chapters:
        raise HTTPException(status_code=400, detail="No chapters to export")
    
    # Get citations
    citations = db.query(Citation).filter(Citation.project_id == project_id).all()
    
    # Ensure exports directory exists
    exports_dir = Path("exports")
    exports_dir.mkdir(exist_ok=True)
    
    # Generate filename
    book_title = project.title or f"book_{project_id}"
    safe_title = "".join(c if c.isalnum() or c in " -_" else "" for c in book_title).strip()
    safe_title = safe_title.replace(" ", "_")[:50]
    
    if export_req.format.lower() == "latex":
        filename = f"{safe_title}.tex"
        filepath = exports_dir / filename
        generate_latex_book(project, chapters, citations, filepath)
    elif export_req.format.lower() == "docx":
        filename = f"{safe_title}.docx"
        filepath = exports_dir / filename
        generate_docx_book(project, chapters, citations, filepath)
    else:
        raise HTTPException(status_code=400, detail=f"Unsupported format: {export_req.format}")
    
    return ExportResponse(
        filename=filename,
        format=export_req.format,
        download_url=f"/api/v1/projects/{project_id}/export/download/{filename}"
    )


@router.get("/{project_id}/export/download/{filename}")
def download_export(project_id: int, filename: str):
    """Download an exported file."""
    filepath = Path("exports") / filename
    
    if not filepath.exists():
        raise HTTPException(status_code=404, detail="Export file not found")
    
    # Determine media type
    if filename.endswith(".tex"):
        media_type = "application/x-tex"
    elif filename.endswith(".docx"):
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    else:
        media_type = "application/octet-stream"
    
    return FileResponse(
        path=filepath,
        filename=filename,
        media_type=media_type
    )
