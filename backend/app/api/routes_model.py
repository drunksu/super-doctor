"""Model connection test (text + optional image capability)."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.agents.model_probe import probe_model
from app.api.deps import current_user
from app.db.models import User
from app.model_config import ModelConfig, model_config_dependency

router = APIRouter(tags=["model"])


@router.post("/model/test")
async def test_model(
    _user: User = Depends(current_user),
    model_config: ModelConfig = Depends(model_config_dependency),
) -> dict:
    return await probe_model(model_config)
