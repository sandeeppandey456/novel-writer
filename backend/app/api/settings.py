import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from cryptography.fernet import Fernet
import base64
import hashlib

from app.core.database import get_db
from app.core.config import settings
from app.models.models import APIKey
from app.models.schemas import APIKeyCreate, APIKeyResponse

logger = logging.getLogger(__name__)

router = APIRouter()


def get_encryption_key() -> bytes:
    """Generate a consistent encryption key from the config secret."""
    key = hashlib.sha256(settings.encryption_key.encode()).digest()
    return base64.urlsafe_b64encode(key)


def encrypt_api_key(api_key: str) -> str:
    """Encrypt an API key."""
    fernet = Fernet(get_encryption_key())
    return fernet.encrypt(api_key.encode()).decode()


def decrypt_api_key(encrypted_key: str) -> str:
    """Decrypt an API key."""
    fernet = Fernet(get_encryption_key())
    return fernet.decrypt(encrypted_key.encode()).decode()


@router.post("/api-keys", response_model=APIKeyResponse)
def save_api_key(key_data: APIKeyCreate, db: Session = Depends(get_db)):
    """Save or update an API key for a provider."""
    provider = key_data.provider.lower()
    
    # Validate provider
    valid_providers = ["openai", "google", "anthropic", "xai", "groq"]
    if provider not in valid_providers:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid provider. Must be one of: {', '.join(valid_providers)}"
        )
    
    # Encrypt the key
    encrypted = encrypt_api_key(key_data.api_key)
    
    # Check if key already exists
    existing = db.query(APIKey).filter(APIKey.provider == provider).first()
    
    if existing:
        existing.encrypted_key = encrypted
        existing.default_model = key_data.default_model
        db.commit()
        db.refresh(existing)
        return APIKeyResponse(
            provider=provider,
            is_configured=True,
            default_model=existing.default_model,
            updated_at=existing.updated_at
        )
    else:
        new_key = APIKey(
            provider=provider, 
            encrypted_key=encrypted,
            default_model=key_data.default_model
        )
        db.add(new_key)
        db.commit()
        db.refresh(new_key)
        return APIKeyResponse(
            provider=provider,
            is_configured=True,
            default_model=new_key.default_model,
            updated_at=new_key.updated_at
        )


@router.get("/api-keys", response_model=List[APIKeyResponse])
def list_api_keys(db: Session = Depends(get_db)):
    """List all configured API keys (without revealing the actual keys)."""
    keys = db.query(APIKey).all()
    return [
        APIKeyResponse(
            provider=key.provider,
            is_configured=True,
            default_model=key.default_model,
            updated_at=key.updated_at
        )
        for key in keys
    ]


@router.delete("/api-keys/{provider}")
def delete_api_key(provider: str, db: Session = Depends(get_db)):
    """Delete an API key."""
    key = db.query(APIKey).filter(APIKey.provider == provider.lower()).first()
    if not key:
        raise HTTPException(status_code=404, detail="API key not found")
    
    db.delete(key)
    db.commit()
    return {"message": f"API key for {provider} deleted"}


@router.post("/api-keys/{provider}/test")
def test_api_key(provider: str, db: Session = Depends(get_db)):
    """Test if an API key is valid."""
    key = db.query(APIKey).filter(APIKey.provider == provider.lower()).first()
    if not key:
        raise HTTPException(status_code=404, detail="API key not found")
    
    try:
        decrypted = decrypt_api_key(key.encrypted_key)
        # For now, just check if we can decrypt it
        # In production, you'd make a test API call
        return {
            "provider": provider,
            "status": "valid",
            "message": "API key is configured and decryptable"
        }
    except Exception as e:
        logger.error(f"Error testing API key: {e}")
        return {
            "provider": provider,
            "status": "error",
            "message": "Failed to validate API key"
        }


def get_api_key_for_provider(provider: str, db: Session) -> str:
    """Get decrypted API key for a provider."""
    key = db.query(APIKey).filter(APIKey.provider == provider.lower()).first()
    if not key:
        raise ValueError(f"No API key configured for {provider}")
    return decrypt_api_key(key.encrypted_key)
