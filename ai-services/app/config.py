from pathlib import Path
import os
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _resolve_path(relative_or_abs: str) -> Path:
    path = Path(relative_or_abs)
    return path if path.is_absolute() else (BASE_DIR / path).resolve()


class Settings:
    host: str = os.getenv("HOST", "127.0.0.1")
    port: int = int(os.getenv("PORT", "8000"))
    environment: str = os.getenv("ENVIRONMENT", "development")

    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_chat_model: str = os.getenv("GEMINI_CHAT_MODEL", "gemini-2.0-flash").strip()
    gemini_vision_model: str = os.getenv("GEMINI_VISION_MODEL", "gemini-2.0-flash").strip()

    embedding_model_name: str = os.getenv(
        "EMBEDDING_MODEL_NAME",
        "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
    ).strip()

    pdf_data_dir: Path = _resolve_path(os.getenv("PDF_DATA_DIR", "data/pdfs"))
    faiss_index_dir: Path = _resolve_path(os.getenv("FAISS_INDEX_DIR", "faiss_index"))

    chunk_size: int = int(os.getenv("CHUNK_SIZE", "900"))
    chunk_overlap: int = int(os.getenv("CHUNK_OVERLAP", "150"))
    rag_top_k: int = int(os.getenv("RAG_TOP_K", "4"))
    rag_min_similarity: float = float(os.getenv("RAG_MIN_SIMILARITY", "0.35"))

    max_image_size_bytes: int = int(os.getenv("MAX_IMAGE_SIZE_MB", "5")) * 1024 * 1024


settings = Settings()
