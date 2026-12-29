import base64
from io import BytesIO
import json
import re
from typing import Optional

from langchain_core.messages import HumanMessage, SystemMessage
from PIL import Image, UnidentifiedImageError

from app.config import settings
from app.schemas import FarmContext, LeafAnalysisData
from app.services.llm_service import LANGUAGE_NAMES, extract_text_content, gemini_service
from app.services.rag_service import ServiceError


ALLOWED_IMAGE_TYPES = {
    "image/jpeg": "JPEG",
    "image/png": "PNG",
    "image/webp": "WEBP",
}

DEFAULT_DISCLAIMERS = {
    "en": (
        "Possible assessment only — not a confirmed diagnosis. Do not apply pesticides or chemical "
        "doses based solely on a photo. Consult a local Krishi Vigyan Kendra (KVK) or qualified "
        "agriculture officer for confirmation."
    ),
    "hi": (
        "यह केवल संभावित आकलन है, पक्का निदान नहीं। केवल फोटो के आधार पर किसी कीटनाशक या रसायन की "
        "खुराक का उपयोग न करें। पुष्टि के लिए अपने नजदीकी कृषि विज्ञान केंद्र (KVK) या कृषि अधिकारी से सलाह लें।"
    ),
    "mr": (
        "हे केवळ संभाव्य मूल्यांकन आहे, निश्चित निदान नाही. केवळ फोटोच्या आधारे कीटकनाशकांची मात्रा किंवा "
        "फवारणी करू नका. खात्रीसाठी जवळच्या कृषी विज्ञान केंद्र (KVK) किंवा कृषी अधिकाऱ्यांचा सल्ला घ्या."
    ),
}


def _extract_json_object(raw_text: str) -> dict:
    cleaned = raw_text.strip()
    # Strip optional markdown code fences
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)

    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
    if match:
        parsed = json.loads(match.group(0))
        if isinstance(parsed, dict):
            return parsed

    raise ValueError("Model output did not contain valid JSON.")


def _to_string_list(value, fallback: list[str]) -> list[str]:
    if isinstance(value, list):
        items = [str(item).strip() for item in value if str(item).strip()]
        if items:
            return items
    if isinstance(value, str) and value.strip():
        return [value.strip()]
    return fallback


def validate_image_bytes(image_bytes: bytes, content_type: str) -> str:
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise ServiceError(
            400,
            "Only JPEG, PNG, and WebP images are supported.",
            "INVALID_FILE_TYPE",
        )

    if len(image_bytes) == 0:
        raise ServiceError(400, "Uploaded image file is empty.", "EMPTY_FILE")

    if len(image_bytes) > settings.max_image_size_bytes:
        raise ServiceError(
            400,
            f"Uploaded image must be {settings.max_image_size_bytes // (1024 * 1024)} MB or smaller.",
            "FILE_TOO_LARGE",
        )

    try:
        with Image.open(BytesIO(image_bytes)) as img:
            img.verify()
    except (UnidentifiedImageError, OSError) as exc:
        raise ServiceError(
            400,
            "The uploaded file is not a valid readable image.",
            "INVALID_IMAGE",
        ) from exc

    return content_type


def analyze_leaf(
    image_bytes: bytes,
    content_type: str,
    crop: str,
    language: str,
    farm: Optional[FarmContext] = None,
) -> LeafAnalysisData:
    verified_mime = validate_image_bytes(image_bytes, content_type)

    if not gemini_service.configured or gemini_service.vision_llm is None:
        raise ServiceError(
            503,
            "Gemini API key is not configured. Set GEMINI_API_KEY in ai-services/.env.",
            "LLM_NOT_CONFIGURED",
        )

    encoded_image = base64.b64encode(image_bytes).decode("utf-8")
    target_language = LANGUAGE_NAMES.get(language, "English")

    farm_note = ""
    if farm:
        details = [
            f"State: {farm.state}" if farm.state else "",
            f"District: {farm.district}" if farm.district else "",
            f"Soil: {farm.soilType}" if farm.soilType else "",
            f"Irrigation: {farm.irrigationType}" if farm.irrigationType else "",
        ]
        details_str = ", ".join(filter(None, details))
        if details_str:
            farm_note = f"\nOptional farm context: {details_str}."

    system_prompt = (
        "You are AgriSahayak, an agricultural assistant helping Indian farmers inspect a leaf photo.\n"
        "SAFETY & HONESTY RULES:\n"
        "1. Treat your output strictly as a POSSIBLE visual assessment, NEVER a confirmed diagnosis.\n"
        "2. Do NOT recommend specific pesticide names, fungicides, herbicides, or chemical dosages based only on a photo.\n"
        "3. Safe next steps should focus on non-chemical observation, isolation, sanitation, watering checks, "
        "taking clearer photos, and consulting local extension experts.\n"
        "4. If the photo is blurry, dark, or does not clearly show a plant leaf, state that clearly.\n"
        f"5. Write ALL values in {target_language}.\n"
        "6. Return ONLY valid JSON matching this exact schema (no markdown, no extra commentary):\n"
        "{\n"
        '  "visibleSymptoms": ["..."],\n'
        '  "possibleCauses": ["..."],\n'
        '  "safeNextSteps": ["..."],\n'
        '  "whenToContactExpert": ["..."],\n'
        '  "confidenceNote": "..."\n'
        "}"
    )

    human_message = HumanMessage(
        content=[
            {
                "type": "text",
                "text": (
                    f"Crop selected by farmer: {crop}.{farm_note}\n"
                    "Inspect this leaf image and return the JSON assessment."
                ),
            },
            {
                "type": "image_url",
                "image_url": {
                    "url": f"data:{verified_mime};base64,{encoded_image}",
                },
            },
        ]
    )

    try:
        response = gemini_service.vision_llm.invoke(
            [
                SystemMessage(content=system_prompt),
                human_message,
            ]
        )
        raw_content = extract_text_content(response.content)
        parsed = _extract_json_object(raw_content)
    except ValueError as exc:
        raise ServiceError(
            502,
            "The AI model returned an unexpected format for the leaf assessment. Please try again.",
            "LLM_PARSE_FAILED",
        ) from exc
    except Exception as exc:
        raise ServiceError(
            502,
            "Failed to analyze the leaf image with Gemini. Check GEMINI_API_KEY and try again.",
            "LLM_REQUEST_FAILED",
        ) from exc

    return LeafAnalysisData(
        assessmentLabel="Possible assessment (not a confirmed diagnosis)",
        disclaimer=DEFAULT_DISCLAIMERS.get(language, DEFAULT_DISCLAIMERS["en"]),
        visibleSymptoms=_to_string_list(
            parsed.get("visibleSymptoms"),
            ["Unable to clearly list visible symptoms from this image."],
        ),
        possibleCauses=_to_string_list(
            parsed.get("possibleCauses"),
            ["Multiple factors (nutrient stress, weather, pests, or disease) may cause similar leaf appearance."],
        ),
        safeNextSteps=_to_string_list(
            parsed.get("safeNextSteps"),
            [
                "Inspect nearby plants to see how widespread the issue is.",
                "Take clear daylight photos of both upper and lower leaf surfaces.",
                "Share photos and samples with your local agriculture extension office before any treatment.",
            ],
        ),
        whenToContactExpert=_to_string_list(
            parsed.get("whenToContactExpert"),
            [
                "Contact your local Krishi Vigyan Kendra (KVK) or district agriculture officer if symptoms spread rapidly or affect a large portion of the crop.",
            ],
        ),
        confidenceNote=str(
            parsed.get("confidenceNote")
            or "Visual assessment from a single photo has limitations and cannot replace field inspection."
        ).strip(),
        language=language,
    )
