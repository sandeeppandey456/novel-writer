"""
Model Manager - BYOK (Bring Your Own Key) support for multiple LLM providers.
"""
import logging
from typing import Optional
from sqlalchemy.orm import Session

from app.models.models import APIKey
from app.api.settings import decrypt_api_key

logger = logging.getLogger(__name__)


class ModelManager:
    """Manager for creating LLM model instances based on provider and API keys."""
    
    SUPPORTED_PROVIDERS = {
        "openai": {
            "models": ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"],
            "default": "gpt-4o"
        },
        "google": {
            "models": [
                "gemini-2.5-flash",      # Stable, fastest
                "gemini-2.5-pro",        # Stable, most capable
                "gemini-3-flash-preview", # Preview
                "gemini-3-pro-preview",   # Preview
                "gemini-3-pro-image-preview",  # Image generation
                "gemini-2.0-flash-exp",
            ],
            "default": "gemini-2.5-flash"
        },
        "anthropic": {
            "models": ["claude-3-5-sonnet-20241022", "claude-3-opus-20240229", "claude-3-haiku-20240307"],
            "default": "claude-3-5-sonnet-20241022"
        },
        "xai": {
            "models": ["grok-2", "grok-beta"],
            "default": "grok-2"
        },
        "groq": {
            "models": ["llama-3.3-70b-versatile", "mixtral-8x7b-32768"],
            "default": "llama-3.3-70b-versatile"
        },
        "nvidia": {
            "models": [
                "moonshotai/kimi-k2.5",                    # Kimi K2.5 with thinking mode
                "nvidia/llama-3.3-nemotron-super-49b-v1",  # Nemotron Super 49B
                "nvidia/llama-3.1-nemotron-ultra-253b-v1", # Nemotron Ultra 253B
                "mistralai/mistral-large-2-instruct",      # Mistral Large 2
                "qwen/qwen2.5-coder-32b-instruct",         # Qwen 2.5 Coder
                "deepseek-ai/deepseek-r1",                 # DeepSeek R1
            ],
            "default": "moonshotai/kimi-k2.5"
        }
    }
    
    def __init__(self, db: Session):
        logger.info("🔧 [ModelManager] Initializing Model Manager...")
        self.db = db
        self._api_keys = {}
        self._default_models = {}
        self._load_api_keys()
        logger.info(f"🔧 [ModelManager] Loaded {len(self._api_keys)} API key(s)")
    
    def _load_api_keys(self):
        """Load all API keys from database."""
        logger.debug("🔧 [ModelManager] Loading API keys from database...")
        keys = self.db.query(APIKey).all()
        for key in keys:
            try:
                self._api_keys[key.provider] = decrypt_api_key(key.encrypted_key)
                self._default_models[key.provider] = key.default_model
                logger.debug(f"🔧 [ModelManager] Loaded key for provider: {key.provider}")
            except Exception as e:
                logger.error(f"🔧 [ModelManager] Failed to decrypt API key for {key.provider}: {e}")
    
    def get_api_key(self, provider: str) -> Optional[str]:
        """Get API key for a provider."""
        return self._api_keys.get(provider.lower())
    
    def get_default_model(self, provider: str) -> Optional[str]:
        """Get default model for a provider."""
        return self._default_models.get(provider.lower())
    
    def has_provider(self, provider: str) -> bool:
        """Check if provider is configured."""
        return provider.lower() in self._api_keys
    
    def get_model(self, provider: str, model_id: Optional[str] = None):
        """
        Get an Agno model instance for the specified provider.
        
        Args:
            provider: LLM provider name (openai, google, anthropic, xai, groq, nvidia)
            model_id: Optional specific model ID, uses default if not provided
            
        Returns:
            Agno model instance
        """
        provider = provider.lower()
        api_key = self.get_api_key(provider)
        
        if not api_key:
            logger.error(f"🔧 [ModelManager] No API key configured for {provider}")
            raise ValueError(f"No API key configured for {provider}")
        
        if provider not in self.SUPPORTED_PROVIDERS:
            logger.error(f"🔧 [ModelManager] Unsupported provider: {provider}")
            raise ValueError(f"Unsupported provider: {provider}")
        
        # Use stored default model, or fallback to provider default
        if not model_id:
            model_id = self.get_default_model(provider) or self.SUPPORTED_PROVIDERS[provider]["default"]
        
        logger.info(f"🔧 [ModelManager] Creating model instance: provider={provider}, model={model_id}")
        
        if provider == "openai":
            from agno.models.openai import OpenAIChat
            logger.info(f"🔧 [ModelManager] Initializing OpenAI model: {model_id}")
            return OpenAIChat(id=model_id, api_key=api_key)
        
        elif provider == "google":
            from agno.models.google import Gemini
            logger.info(f"🔧 [ModelManager] Initializing Google Gemini model: {model_id}")
            return Gemini(id=model_id, api_key=api_key)
        
        elif provider == "anthropic":
            from agno.models.anthropic import Claude
            logger.info(f"🔧 [ModelManager] Initializing Anthropic Claude model: {model_id}")
            return Claude(id=model_id, api_key=api_key)
        
        elif provider == "xai":
            from agno.models.xai import xAI
            logger.info(f"🔧 [ModelManager] Initializing xAI Grok model: {model_id}")
            return xAI(id=model_id, api_key=api_key)
        
        elif provider == "groq":
            from agno.models.groq import Groq
            logger.info(f"🔧 [ModelManager] Initializing Groq model: {model_id}")
            return Groq(id=model_id, api_key=api_key)
        
        elif provider == "nvidia":
            # NVIDIA NIM uses OpenAI-compatible API with custom base URL
            from agno.models.openai import OpenAIChat
            logger.info(f"🔧 [ModelManager] Initializing NVIDIA NIM model: {model_id}")
            return OpenAIChat(
                id=model_id,
                api_key=api_key,
                base_url="https://integrate.api.nvidia.com/v1"
            )
        
        else:
            logger.error(f"🔧 [ModelManager] Unknown provider: {provider}")
            raise ValueError(f"Unknown provider: {provider}")
    
    @classmethod
    def get_available_models(cls, provider: str) -> list:
        """Get list of available models for a provider."""
        provider = provider.lower()
        if provider in cls.SUPPORTED_PROVIDERS:
            return cls.SUPPORTED_PROVIDERS[provider]["models"]
        return []
