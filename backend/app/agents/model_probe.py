"""One-shot model connectivity test.

The text probe proves the endpoint and key work. The image probe decides whether the
configured model can read a lab-report photo, so the UI can short-circuit unsupported
models instead of uploading a file that will fail.
"""

from __future__ import annotations

import asyncio
import time

from pydantic_ai import Agent, BinaryImage
from pydantic_ai.models import ModelSettings

from app.agents.models import get_model
from app.agents.prompts import MODEL_TEXT_PROBE_PROMPT, MODEL_VISION_PROBE_PROMPT
from app.agents.vision_probe_asset import VISION_PROBE_PNG
from app.model_config import ModelConfig, redact

_IMAGE_BYTES = VISION_PROBE_PNG


async def probe_model(config: ModelConfig) -> dict:
    started = time.perf_counter()
    model = get_model("worker", config)
    if model is None:
        return {
            "ok": False,
            "vision": False,
            "latency_ms": 0,
            "message": "尚未配置模型",
        }

    try:
        agent = Agent(
            model,
            instructions=MODEL_TEXT_PROBE_PROMPT,
            model_settings=ModelSettings(max_tokens=20, timeout=20),
        )
        run = await asyncio.wait_for(agent.run("回复 OK"), timeout=25)
        text = (run.output or "").strip()
        ok = bool(text)
    except Exception as exc:  # noqa: BLE001
        return {
            "ok": False,
            "vision": False,
            "latency_ms": int((time.perf_counter() - started) * 1000),
            "message": f"连接失败：{redact(str(exc), config.api_key)[:160]}",
        }

    vision = False
    if ok and config.vision is not False:
        try:
            vision_agent = Agent(
                model,
                instructions=MODEL_VISION_PROBE_PROMPT,
                model_settings=ModelSettings(max_tokens=20, timeout=20),
            )
            image = BinaryImage(data=_IMAGE_BYTES, media_type="image/png")
            vision_run = await asyncio.wait_for(
                vision_agent.run(["图里的数字是多少？", image]),
                timeout=25,
            )
            vision = "42" in (vision_run.output or "")
        except Exception:  # noqa: BLE001 - no vision capability is a normal answer
            vision = False

    latency = int((time.perf_counter() - started) * 1000)
    return {
        "ok": ok,
        "vision": vision,
        "latency_ms": latency,
        "message": "连接成功，支持图片" if vision else "连接成功，仅文本",
    }
