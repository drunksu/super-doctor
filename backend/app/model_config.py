"""Per-request model configuration (BYO key).

The browser owns the key. It travels in request headers for the model-dependent calls and
lives only in this process for the duration of that request (and any background task it
starts). Nothing here is persisted or logged: `api_key` is excluded from repr, and callers
must redact it from error text.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from urllib.parse import urlparse

from fastapi import Header

from app.config import settings


def _config_error(code: str, message: str) -> None:
    # Imported lazily: `app.api` imports every route, and routes import this module.
    from app.api.errors import ApiError

    raise ApiError(code, message, 400)


@dataclass(frozen=True)
class ModelConfig:
    provider: str = "default"
    base_url: str | None = None
    model: str | None = None
    api_key: str | None = field(default=None, repr=False)
    vision: bool | None = None
    user_supplied: bool = False

    @property
    def enabled(self) -> bool:
        return bool(self.api_key) or settings.live_model_enabled

    @property
    def source(self) -> str:
        if self.api_key:
            return "user"
        return "deployment" if settings.live_model_enabled else "none"


def redact(text: str, secret: str | None) -> str:
    """Never let a provider's echoed key reach the client or the logs."""
    if secret:
        return text.replace(secret, "***")
    return text


def _parse_vision(value: str | None) -> bool | None:
    if value is None:
        return None
    normalized = value.strip().lower()
    if normalized in {"1", "true", "yes", "on"}:
        return True
    if normalized in {"0", "false", "no", "off"}:
        return False
    return None


def _validate_base_url(value: str) -> str:
    parsed = urlparse(value)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        _config_error("model_config_invalid", "模型地址需要是 http 或 https 的完整 URL")
    return value.rstrip("/")


def parse_model_headers(
    provider: str | None,
    base_url: str | None,
    model: str | None,
    api_key: str | None,
    vision: str | None,
) -> ModelConfig:
    key = (api_key or "").strip()
    base = (base_url or "").strip()
    name = (model or "").strip()
    if not key:
        # No user key: the deployment default (if any) handles this request.
        return ModelConfig(vision=False)
    if not base or not name:
        _config_error("model_config_incomplete", "模型配置不完整，请重新填写接入信息")
    return ModelConfig(
        provider=(provider or "custom").strip() or "custom",
        base_url=_validate_base_url(base),
        model=name,
        api_key=key,
        vision=_parse_vision(vision),
        user_supplied=True,
    )


async def model_config_dependency(
    x_model_provider: str | None = Header(default=None, alias="X-Model-Provider"),
    x_model_base_url: str | None = Header(default=None, alias="X-Model-Base-URL"),
    x_model_name: str | None = Header(default=None, alias="X-Model-Name"),
    x_model_key: str | None = Header(default=None, alias="X-Model-Key"),
    x_model_vision: str | None = Header(default=None, alias="X-Model-Vision"),
) -> ModelConfig:
    return parse_model_headers(
        x_model_provider, x_model_base_url, x_model_name, x_model_key, x_model_vision
    )
