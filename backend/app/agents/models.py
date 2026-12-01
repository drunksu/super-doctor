"""Model factory.

One OpenAI-compatible adapter handles every user-supplied provider. The deployment `.env`
key remains the fallback for a demo deployment, and is never exposed to the browser.
"""

from __future__ import annotations

import logging
from functools import lru_cache

from pydantic_ai.models.openai import OpenAIChatModel
from pydantic_ai.providers.deepseek import DeepSeekProvider
from pydantic_ai.providers.openai import OpenAIProvider

from app.config import settings
from app.model_config import ModelConfig

log = logging.getLogger("super-doctor.models")


@lru_cache(maxsize=1)
def _deployment_provider() -> DeepSeekProvider:
    return DeepSeekProvider(api_key=settings.deepseek_api_key or "")


def get_model(tier: str = "worker", config: ModelConfig | None = None) -> OpenAIChatModel | None:
    """Build a model for this request. User keys are never cached or logged."""
    config = config or ModelConfig()

    if config.user_supplied:
        provider = OpenAIProvider(base_url=config.base_url, api_key=config.api_key)
        log.info("model ready: source=user tier=%s", tier)
        return OpenAIChatModel(config.model or "", provider=provider)

    if not settings.live_model_enabled:
        return None
    name = settings.model_supervisor if tier == "supervisor" else settings.model_worker
    log.info("model ready: source=deployment tier=%s", tier)
    return OpenAIChatModel(name, provider=_deployment_provider())


def model_label(tier: str, config: ModelConfig | None = None) -> str:
    config = config or ModelConfig()
    if config.user_supplied:
        return config.model or "user-model"
    if not settings.live_model_enabled:
        return "mock"
    return settings.model_supervisor if tier == "supervisor" else settings.model_worker


def reset_models() -> None:
    """Tests that flip deployment settings call this."""
    _deployment_provider.cache_clear()
