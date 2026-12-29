from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class FarmContext(BaseModel):
    name: Optional[str] = None
    state: Optional[str] = None
    district: Optional[str] = None
    village: Optional[str] = None
    area: Optional[float] = None
    areaUnit: Optional[str] = None
    soilType: Optional[str] = None
    irrigationType: Optional[str] = None
    currentCrop: Optional[str] = None
    sowingDate: Optional[str] = None


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=1000)
    language: Literal["en", "hi", "mr"] = "en"
    farm: Optional[FarmContext] = None


class SourceReference(BaseModel):
    document: str
    page: int
    similarity: float
    excerpt: str


class ChatResponseData(BaseModel):
    answer: str
    language: str
    insufficientContext: bool
    sources: list[SourceReference] = []


class LeafAnalysisData(BaseModel):
    assessmentLabel: str
    disclaimer: str
    visibleSymptoms: list[str]
    possibleCauses: list[str]
    safeNextSteps: list[str]
    whenToContactExpert: list[str]
    confidenceNote: str
    language: str


class ApiResponse(BaseModel):
    success: bool
    message: str
    data: Optional[Any] = None
    errorCode: Optional[str] = None
