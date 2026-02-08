"""
World Building API - Locations, Events, and Lore management.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import WorldLocation, WorldEvent, WorldLore, BookProject
from app.models.schemas import (
    WorldLocationCreate, WorldLocationUpdate, WorldLocationResponse,
    WorldEventCreate, WorldEventUpdate, WorldEventResponse,
    WorldLoreCreate, WorldLoreUpdate, WorldLoreResponse
)

router = APIRouter()


# ============ Locations CRUD ============

@router.get("/{project_id}/locations", response_model=List[WorldLocationResponse])
def list_locations(project_id: int, db: Session = Depends(get_db)):
    """List all locations in a project."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    locations = db.query(WorldLocation).filter(WorldLocation.project_id == project_id).all()
    return locations


@router.post("/{project_id}/locations", response_model=WorldLocationResponse)
def create_location(project_id: int, location: WorldLocationCreate, db: Session = Depends(get_db)):
    """Create a new location."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db_location = WorldLocation(
        project_id=project_id,
        **location.model_dump()
    )
    db.add(db_location)
    db.commit()
    db.refresh(db_location)
    return db_location


@router.get("/{project_id}/locations/{location_id}", response_model=WorldLocationResponse)
def get_location(project_id: int, location_id: int, db: Session = Depends(get_db)):
    """Get a specific location."""
    location = db.query(WorldLocation).filter(
        WorldLocation.id == location_id,
        WorldLocation.project_id == project_id
    ).first()
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
    return location


@router.put("/{project_id}/locations/{location_id}", response_model=WorldLocationResponse)
def update_location(
    project_id: int,
    location_id: int,
    location_update: WorldLocationUpdate,
    db: Session = Depends(get_db)
):
    """Update a location."""
    location = db.query(WorldLocation).filter(
        WorldLocation.id == location_id,
        WorldLocation.project_id == project_id
    ).first()
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
    
    update_data = location_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(location, key, value)
    
    db.commit()
    db.refresh(location)
    return location


@router.delete("/{project_id}/locations/{location_id}")
def delete_location(project_id: int, location_id: int, db: Session = Depends(get_db)):
    """Delete a location."""
    location = db.query(WorldLocation).filter(
        WorldLocation.id == location_id,
        WorldLocation.project_id == project_id
    ).first()
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")
    
    db.delete(location)
    db.commit()
    return {"message": "Location deleted successfully"}


# ============ Events/Timeline CRUD ============

@router.get("/{project_id}/events", response_model=List[WorldEventResponse])
def list_events(project_id: int, db: Session = Depends(get_db)):
    """List all events in a project, ordered by timeline."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    events = db.query(WorldEvent).filter(
        WorldEvent.project_id == project_id
    ).order_by(WorldEvent.timeline_order).all()
    return events


@router.post("/{project_id}/events", response_model=WorldEventResponse)
def create_event(project_id: int, event: WorldEventCreate, db: Session = Depends(get_db)):
    """Create a new timeline event."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db_event = WorldEvent(
        project_id=project_id,
        **event.model_dump()
    )
    db.add(db_event)
    db.commit()
    db.refresh(db_event)
    return db_event


@router.get("/{project_id}/events/{event_id}", response_model=WorldEventResponse)
def get_event(project_id: int, event_id: int, db: Session = Depends(get_db)):
    """Get a specific event."""
    event = db.query(WorldEvent).filter(
        WorldEvent.id == event_id,
        WorldEvent.project_id == project_id
    ).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@router.put("/{project_id}/events/{event_id}", response_model=WorldEventResponse)
def update_event(
    project_id: int,
    event_id: int,
    event_update: WorldEventUpdate,
    db: Session = Depends(get_db)
):
    """Update an event."""
    event = db.query(WorldEvent).filter(
        WorldEvent.id == event_id,
        WorldEvent.project_id == project_id
    ).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    update_data = event_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(event, key, value)
    
    db.commit()
    db.refresh(event)
    return event


@router.delete("/{project_id}/events/{event_id}")
def delete_event(project_id: int, event_id: int, db: Session = Depends(get_db)):
    """Delete an event."""
    event = db.query(WorldEvent).filter(
        WorldEvent.id == event_id,
        WorldEvent.project_id == project_id
    ).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    db.delete(event)
    db.commit()
    return {"message": "Event deleted successfully"}


# ============ Lore/Glossary CRUD ============

@router.get("/{project_id}/lore", response_model=List[WorldLoreResponse])
def list_lore(project_id: int, category: str = None, db: Session = Depends(get_db)):
    """List all lore entries, optionally filtered by category."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    query = db.query(WorldLore).filter(WorldLore.project_id == project_id)
    if category:
        query = query.filter(WorldLore.category == category)
    
    return query.all()


@router.post("/{project_id}/lore", response_model=WorldLoreResponse)
def create_lore(project_id: int, lore: WorldLoreCreate, db: Session = Depends(get_db)):
    """Create a new lore entry."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db_lore = WorldLore(
        project_id=project_id,
        **lore.model_dump()
    )
    db.add(db_lore)
    db.commit()
    db.refresh(db_lore)
    return db_lore


@router.get("/{project_id}/lore/{lore_id}", response_model=WorldLoreResponse)
def get_lore(project_id: int, lore_id: int, db: Session = Depends(get_db)):
    """Get a specific lore entry."""
    lore = db.query(WorldLore).filter(
        WorldLore.id == lore_id,
        WorldLore.project_id == project_id
    ).first()
    if not lore:
        raise HTTPException(status_code=404, detail="Lore entry not found")
    return lore


@router.put("/{project_id}/lore/{lore_id}", response_model=WorldLoreResponse)
def update_lore(
    project_id: int,
    lore_id: int,
    lore_update: WorldLoreUpdate,
    db: Session = Depends(get_db)
):
    """Update a lore entry."""
    lore = db.query(WorldLore).filter(
        WorldLore.id == lore_id,
        WorldLore.project_id == project_id
    ).first()
    if not lore:
        raise HTTPException(status_code=404, detail="Lore entry not found")
    
    update_data = lore_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(lore, key, value)
    
    db.commit()
    db.refresh(lore)
    return lore


@router.delete("/{project_id}/lore/{lore_id}")
def delete_lore(project_id: int, lore_id: int, db: Session = Depends(get_db)):
    """Delete a lore entry."""
    lore = db.query(WorldLore).filter(
        WorldLore.id == lore_id,
        WorldLore.project_id == project_id
    ).first()
    if not lore:
        raise HTTPException(status_code=404, detail="Lore entry not found")
    
    db.delete(lore)
    db.commit()
    return {"message": "Lore entry deleted successfully"}
