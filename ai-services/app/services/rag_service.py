from pathlib import Path
from typing import Optional
from langchain_community.vectorstores import FAISS
from langchain_core.embeddings import Embeddings
from langchain_core.messages import HumanMessage, SystemMessage
from sentence_transformers import SentenceTransformer

from app.config import settings
from app.schemas import ChatResponseData, FarmContext, SourceReference
from app.services.llm_service import LANGUAGE_NAMES, extract_text_content, gemini_service


INSUFFICIENT_MESSAGES = {
    "en": (
        "The available agricultural reference documents do not contain enough reliable information "
        "to answer this question. Please consult your local Krishi Vigyan Kendra (KVK) or district "
        "agriculture officer, or ask a question covered by the uploaded PDF documents."
    ),
    "hi": (
        "उपलब्ध कृषि संदर्भ दस्तावेजों में इस प्रश्न का विश्वसनीय उत्तर देने के लिए पर्याप्त जानकारी "
        "नहीं है। कृपया अपने नजदीकी कृषि विज्ञान केंद्र (KVK) या जिला कृषि अधिकारी से संपर्क करें, "
        "या अपलोड किए गए PDF दस्तावेजों से संबंधित प्रश्न पूछें।"
    ),
    "mr": (
        "उपलब्ध कृषी संदर्भ दस्तऐवजांमध्ये या प्रश्नाचे विश्वसनीय उत्तर देण्यासाठी पुरेशी माहिती नाही. "
        "कृपया आपल्या जवळच्या कृषी विज्ञान केंद्र (KVK) किंवा जिल्हा कृषी अधिकाऱ्यांशी संपर्क साधा, "
        "किंवा अपलोड केलेल्या PDF दस्तऐवजांशी संबंधित प्रश्न विचारा."
    ),
}


class MultilingualEmbeddings(Embeddings):
    """Thin LangChain Embeddings wrapper around SentenceTransformer."""

    def __init__(self, model_name: str) -> None:
        self.model = SentenceTransformer(model_name)

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        vectors = self.model.encode(texts, normalize_embeddings=True, show_progress_bar=False)
        return vectors.tolist()

    def embed_query(self, text: str) -> list[float]:
        vector = self.model.encode([text], normalize_embeddings=True, show_progress_bar=False)[0]
        return vector.tolist()


class ServiceError(Exception):
    def __init__(self, status_code: int, message: str, error_code: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message
        self.error_code = error_code


class RagService:
    """Loads the multilingual embedding model and FAISS index once at FastAPI startup."""

    def __init__(self) -> None:
        self.embeddings: Optional[MultilingualEmbeddings] = None
        self.vector_store: Optional[FAISS] = None
        self.index_loaded: bool = False
        self.load_error: Optional[str] = None

    def load(self) -> None:
        index_file = settings.faiss_index_dir / "index.faiss"
        metadata_file = settings.faiss_index_dir / "index.pkl"

        if not index_file.exists() or not metadata_file.exists():
            self.index_loaded = False
            self.load_error = (
                "FAISS index not found. Add PDFs to ai-services/data/pdfs/ and run "
                "`python scripts/build_index.py` before starting the AI service."
            )
            return

        try:
            self.embeddings = MultilingualEmbeddings(settings.embedding_model_name)
            # Safe because this index is generated locally by scripts/build_index.py
            self.vector_store = FAISS.load_local(
                str(settings.faiss_index_dir),
                self.embeddings,
                allow_dangerous_deserialization=True,
            )
            self.index_loaded = True
            self.load_error = None
        except Exception as exc:
            self.index_loaded = False
            self.load_error = f"Failed to load FAISS index: {exc}"

    @staticmethod
    def _distance_to_similarity(squared_l2_distance: float) -> float:
        # For unit-normalized vectors: ||u - v||^2 = 2 - 2 * cos(theta)
        similarity = 1.0 - (float(squared_l2_distance) / 2.0)
        return round(max(-1.0, min(1.0, similarity)), 3)

    @staticmethod
    def _format_farm_context(farm: Optional[FarmContext]) -> str:
        if not farm:
            return "No active farm selected."

        parts = []
        if farm.name:
            parts.append(f"Farm name: {farm.name}")
        if farm.village or farm.district or farm.state:
            loc = ", ".join(filter(None, [farm.village, farm.district, farm.state]))
            parts.append(f"Location: {loc}")
        if farm.area and farm.areaUnit:
            parts.append(f"Area: {farm.area} {farm.areaUnit}")
        if farm.soilType:
            parts.append(f"Soil type: {farm.soilType}")
        if farm.irrigationType:
            parts.append(f"Irrigation type: {farm.irrigationType}")
        if farm.currentCrop:
            parts.append(f"Current crop: {farm.currentCrop}")
        if farm.sowingDate:
            parts.append(f"Sowing date: {farm.sowingDate}")

        return "\n".join(parts) if parts else "No active farm details provided."

    def answer_question(
        self,
        question: str,
        language: str,
        farm: Optional[FarmContext] = None,
    ) -> ChatResponseData:
        if not self.index_loaded or self.vector_store is None:
            raise ServiceError(
                503,
                self.load_error
                or "Agricultural knowledge index is not loaded. Run scripts/build_index.py first.",
                "INDEX_NOT_FOUND",
            )

        if not gemini_service.configured or gemini_service.chat_llm is None:
            raise ServiceError(
                503,
                "Gemini API key is not configured. Set GEMINI_API_KEY in ai-services/.env.",
                "LLM_NOT_CONFIGURED",
            )

        # Combine crop/state briefly with the question to improve retrieval relevance
        retrieval_query = question
        if farm and farm.currentCrop:
            retrieval_query = f"{question} (crop: {farm.currentCrop})"

        raw_results = self.vector_store.similarity_search_with_score(
            retrieval_query,
            k=settings.rag_top_k,
        )

        matched_sources: list[SourceReference] = []
        context_blocks: list[str] = []

        for doc, distance in raw_results:
            similarity = self._distance_to_similarity(distance)
            if similarity < settings.rag_min_similarity:
                continue

            document_name = Path(str(doc.metadata.get("source", "Unknown document"))).name
            page_number = int(doc.metadata.get("page", 1))
            snippet = " ".join(doc.page_content.strip().split())
            excerpt = snippet[:220] + ("..." if len(snippet) > 220 else "")

            matched_sources.append(
                SourceReference(
                    document=document_name,
                    page=page_number,
                    similarity=similarity,
                    excerpt=excerpt,
                )
            )
            context_blocks.append(
                f"[Document: {document_name}, Page: {page_number}]\n{doc.page_content.strip()}"
            )

        # Never guess if retrieved PDF passages are below the relevance threshold
        if not context_blocks:
            return ChatResponseData(
                answer=INSUFFICIENT_MESSAGES.get(language, INSUFFICIENT_MESSAGES["en"]),
                language=language,
                insufficientContext=True,
                sources=[],
            )

        target_language = LANGUAGE_NAMES.get(language, "English")
        context_text = "\n\n---\n\n".join(context_blocks)
        farm_text = self._format_farm_context(farm)

        system_prompt = (
            "You are AgriSahayak, a helpful agricultural advisory assistant for Indian farmers.\n"
            "STRICT GROUNDING RULES:\n"
            "1. Answer ONLY using facts present in the PROVIDED DOCUMENT EXCERPTS below.\n"
            "2. Do NOT invent chemical dosages, subsidy amounts, dates, or unsupported advice.\n"
            "3. If the provided excerpts do not contain enough information to answer the question accurately, "
            "reply starting with 'INSUFFICIENT_CONTEXT:' followed by a polite explanation in the requested language "
            "advising the farmer to consult a local Krishi Vigyan Kendra (KVK) or agriculture officer.\n"
            "4. Mention the document name and page number naturally where helpful.\n"
            "5. Tailor practical framing to the active farm details only when supported by the excerpts.\n"
            f"6. Respond clearly and simply in {target_language}."
        )

        human_prompt = (
            f"Active Farm Details:\n{farm_text}\n\n"
            f"Farmer Question:\n{question}\n\n"
            f"Provided Document Excerpts:\n{context_text}"
        )

        try:
            response = gemini_service.chat_llm.invoke(
                [
                    SystemMessage(content=system_prompt),
                    HumanMessage(content=human_prompt),
                ]
            )
            answer_text = extract_text_content(response.content)
        except Exception as exc:
            raise ServiceError(
                502,
                "Failed to generate an answer from Gemini. Check GEMINI_API_KEY and network access.",
                "LLM_REQUEST_FAILED",
            ) from exc

        if not answer_text:
            return ChatResponseData(
                answer=INSUFFICIENT_MESSAGES.get(language, INSUFFICIENT_MESSAGES["en"]),
                language=language,
                insufficientContext=True,
                sources=[],
            )

        if answer_text.startswith("INSUFFICIENT_CONTEXT:"):
            cleaned = answer_text.replace("INSUFFICIENT_CONTEXT:", "", 1).strip()
            return ChatResponseData(
                answer=cleaned or INSUFFICIENT_MESSAGES.get(language, INSUFFICIENT_MESSAGES["en"]),
                language=language,
                insufficientContext=True,
                sources=[],
            )

        return ChatResponseData(
            answer=answer_text,
            language=language,
            insufficientContext=False,
            sources=matched_sources,
        )


rag_service = RagService()
