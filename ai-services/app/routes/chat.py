from fastapi import APIRouter
from app.schemas import ChatRequest
from app.services.rag_service import rag_service

router = APIRouter()


@router.post("/chat")
def chat(payload: ChatRequest):
    result = rag_service.answer_question(
        question=payload.question,
        language=payload.language,
        farm=payload.farm,
    )
    return {
        "success": True,
        "message": "Crop advisory generated.",
        "data": result.model_dump(),
    }
