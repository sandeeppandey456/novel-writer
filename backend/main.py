import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.api import projects, outline, chapters, export, settings, characters, worldbuilding, analytics, research
from app.core.config import settings as app_settings
from app.core.database import engine, Base

# Configure logging
logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

logger.info("=" * 50)
logger.info("Starting Novel Writer Agentic Team")
logger.info("=" * 50)

# Create all tables
try:
    logger.info("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created successfully")
except Exception as e:
    logger.error(f"Failed to create database tables: {e}")
    raise

app = FastAPI(
    title="Novel Writer Agentic Team",
    version="1.0.0",
    description="AI-powered book writing platform with research, outlining, writing, and editing agents"
)

# Create exports directory
exports_dir = Path("exports")
exports_dir.mkdir(exist_ok=True)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # TODO: Restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    logger.info(f">>> {request.method} {request.url.path}")
    try:
        response = await call_next(request)
        logger.info(f"<<< {request.method} {request.url.path} - Status: {response.status_code}")
        return response
    except Exception as e:
        logger.error(f"!!! Error processing {request.method} {request.url.path}: {e}")
        raise

# Include Routers
app.include_router(projects.router, prefix="/api/v1/projects", tags=["projects"])
app.include_router(outline.router, prefix="/api/v1/projects", tags=["outline"])
app.include_router(chapters.router, prefix="/api/v1/projects", tags=["chapters"])
app.include_router(export.router, prefix="/api/v1/projects", tags=["export"])
app.include_router(settings.router, prefix="/api/v1/settings", tags=["settings"])
# New feature routers
app.include_router(characters.router, prefix="/api/v1/projects", tags=["characters"])
app.include_router(worldbuilding.router, prefix="/api/v1/projects", tags=["world-building"])
app.include_router(analytics.router, prefix="/api/v1/projects", tags=["analytics"])
app.include_router(research.router, prefix="/api/v1/projects", tags=["research"])

logger.info("All routers registered successfully")

@app.get("/health")
def health_check():
    logger.debug("Health check called")
    return {"status": "ok", "service": "novel-writer"}

@app.on_event("startup")
async def startup_event():
    logger.info("Application startup complete")

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Application shutting down")
