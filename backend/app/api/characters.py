"""
Characters API - CRUD for character management.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import Character, CharacterRelationship, BookProject
from app.models.schemas import (
    CharacterCreate, CharacterUpdate, CharacterResponse,
    CharacterRelationshipCreate, CharacterRelationshipResponse
)

router = APIRouter()


# ============ Characters CRUD ============

@router.get("/{project_id}/characters", response_model=List[CharacterResponse])
def list_characters(project_id: int, db: Session = Depends(get_db)):
    """List all characters in a project."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    characters = db.query(Character).filter(Character.project_id == project_id).all()
    return characters


@router.post("/{project_id}/characters", response_model=CharacterResponse)
def create_character(project_id: int, character: CharacterCreate, db: Session = Depends(get_db)):
    """Create a new character."""
    project = db.query(BookProject).filter(BookProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db_character = Character(
        project_id=project_id,
        **character.model_dump()
    )
    db.add(db_character)
    db.commit()
    db.refresh(db_character)
    return db_character


@router.get("/{project_id}/characters/{character_id}", response_model=CharacterResponse)
def get_character(project_id: int, character_id: int, db: Session = Depends(get_db)):
    """Get a specific character."""
    character = db.query(Character).filter(
        Character.id == character_id,
        Character.project_id == project_id
    ).first()
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")
    return character


@router.put("/{project_id}/characters/{character_id}", response_model=CharacterResponse)
def update_character(
    project_id: int,
    character_id: int,
    character_update: CharacterUpdate,
    db: Session = Depends(get_db)
):
    """Update a character."""
    character = db.query(Character).filter(
        Character.id == character_id,
        Character.project_id == project_id
    ).first()
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")
    
    update_data = character_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(character, key, value)
    
    db.commit()
    db.refresh(character)
    return character


@router.delete("/{project_id}/characters/{character_id}")
def delete_character(project_id: int, character_id: int, db: Session = Depends(get_db)):
    """Delete a character."""
    character = db.query(Character).filter(
        Character.id == character_id,
        Character.project_id == project_id
    ).first()
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")
    
    db.delete(character)
    db.commit()
    return {"message": "Character deleted successfully"}


# ============ Character Relationships ============

@router.get("/{project_id}/characters/{character_id}/relationships", response_model=List[CharacterRelationshipResponse])
def list_character_relationships(project_id: int, character_id: int, db: Session = Depends(get_db)):
    """List all relationships for a character."""
    relationships = db.query(CharacterRelationship).filter(
        CharacterRelationship.project_id == project_id,
        (CharacterRelationship.character_id == character_id) | 
        (CharacterRelationship.related_character_id == character_id)
    ).all()
    return relationships


@router.post("/{project_id}/relationships", response_model=CharacterRelationshipResponse)
def create_relationship(
    project_id: int,
    relationship: CharacterRelationshipCreate,
    db: Session = Depends(get_db)
):
    """Create a relationship between characters."""
    # Verify both characters exist
    char1 = db.query(Character).filter(
        Character.id == relationship.character_id,
        Character.project_id == project_id
    ).first()
    char2 = db.query(Character).filter(
        Character.id == relationship.related_character_id,
        Character.project_id == project_id
    ).first()
    
    if not char1 or not char2:
        raise HTTPException(status_code=404, detail="One or both characters not found")
    
    db_relationship = CharacterRelationship(
        project_id=project_id,
        **relationship.model_dump()
    )
    db.add(db_relationship)
    db.commit()
    db.refresh(db_relationship)
    return db_relationship


@router.delete("/{project_id}/relationships/{relationship_id}")
def delete_relationship(project_id: int, relationship_id: int, db: Session = Depends(get_db)):
    """Delete a character relationship."""
    relationship = db.query(CharacterRelationship).filter(
        CharacterRelationship.id == relationship_id,
        CharacterRelationship.project_id == project_id
    ).first()
    if not relationship:
        raise HTTPException(status_code=404, detail="Relationship not found")
    
    db.delete(relationship)
    db.commit()
    return {"message": "Relationship deleted successfully"}
