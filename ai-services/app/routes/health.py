from fastapi import APIRouter
from app.config import settings
from app.services.llm_service import gemini_service
from app.services.rag_service import rag_service

router = APIRouter()


@router.get("/health")
def health_check():
    return {
        "success": True,
        "message": "AgriSahayak AI service is running.",
        "data": {
            "service": "agrisahayak-ai-service",
            "environment": settings.environment,
            "geminiConfigured": gemini_service.configured,
            "indexLoaded": rag_service.index_loaded,
            "indexMessage": rag_service.load_error or "FAISS index loaded successfully.",
            "embeddingModel": settings.embedding_model_name,
        },
    }
