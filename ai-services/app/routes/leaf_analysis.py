import json
from typing import Optional
from fastapi import APIRouter, File, Form, UploadFile
from pydantic import ValidationError

from app.schemas import FarmContext
from app.services.leaf_service import analyze_leaf
from app.services.rag_service import ServiceError

router = APIRouter()


@router.post("/leaf-analysis")
async def leaf_analysis(
    image: UploadFile = File(...),
    crop: str = Form(..., min_length=2, max_length=80),
    language: str = Form("en"),
    farm_context: Optional[str] = Form(None),
):
    normalized_language = language.strip().lower()
    if normalized_language not in {"en", "hi", "mr"}:
        raise ServiceError(
            400,
            "Language must be 'en' (English), 'hi' (Hindi), or 'mr' (Marathi).",
            "VALIDATION_ERROR",
        )

    parsed_farm: Optional[FarmContext] = None
    if farm_context:
        try:
            farm_dict = json.loads(farm_context)
            parsed_farm = FarmContext(**farm_dict)
        except (json.JSONDecodeError, ValidationError, TypeError) as exc:
            raise ServiceError(400, "Invalid farm context payload.", "VALIDATION_ERROR") from exc

    # Read image into memory only — never written permanently to disk
    image_bytes = await image.read()
    content_type = (image.content_type or "").lower()

    result = analyze_leaf(
        image_bytes=image_bytes,
        content_type=content_type,
        crop=crop.strip(),
        language=normalized_language,
        farm=parsed_farm,
    )

    return {
        "success": True,
        "message": "Leaf assessment completed.",
        "data": result.model_dump(),
    }
