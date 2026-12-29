from typing import Optional
from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import settings


LANGUAGE_NAMES = {
    "en": "English",
    "hi": "Hindi (Devanagari script)",
    "mr": "Marathi (Devanagari script)",
}


class GeminiService:
    """Initializes and holds Gemini chat & vision clients once at startup."""

    def __init__(self) -> None:
        self.chat_llm: Optional[ChatGoogleGenerativeAI] = None
        self.vision_llm: Optional[ChatGoogleGenerativeAI] = None
        self.configured: bool = False

    def load(self) -> None:
        if not settings.gemini_api_key:
            self.configured = False
            return

        self.chat_llm = ChatGoogleGenerativeAI(
            model=settings.gemini_chat_model,
            google_api_key=settings.gemini_api_key,
            temperature=0.2,
            max_retries=1,
            timeout=30,
        )

        self.vision_llm = ChatGoogleGenerativeAI(
            model=settings.gemini_vision_model,
            google_api_key=settings.gemini_api_key,
            temperature=0.2,
            max_retries=1,
            timeout=35,
        )

        self.configured = True


gemini_service = GeminiService()


def extract_text_content(content) -> str:
    """Safely extracts plain text whether Gemini returns a string or content block list."""
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict) and item.get("text"):
                parts.append(str(item["text"]))
        return "\n".join(parts).strip()
    return str(content or "").strip()
