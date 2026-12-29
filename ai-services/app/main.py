from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.routes import chat, health, leaf_analysis
from app.services.llm_service import gemini_service
from app.services.rag_service import ServiceError, rag_service

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("agrisahayak-ai")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Load Gemini client, multilingual embeddings, and FAISS index ONCE at startup
    logger.info("Initializing Gemini client...")
    gemini_service.load()
    logger.info("Gemini configured: %s", gemini_service.configured)

    logger.info("Loading multilingual embeddings and FAISS index...")
    rag_service.load()
    if rag_service.index_loaded:
        logger.info("FAISS index loaded successfully.")
    else:
        logger.warning("FAISS index not loaded: %s", rag_service.load_error)

    yield
    logger.info("AgriSahayak AI service shutting down.")


app = FastAPI(
    title="AgriSahayak AI Service",
    description="RAG crop advisory (English, Hindi, Marathi) and leaf image assessment using Gemini.",
    version="1.0.0",
    lifespan=lifespan,
)


@app.exception_handler(ServiceError)
async def service_error_handler(_request: Request, exc: ServiceError):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": exc.message,
            "errorCode": exc.error_code,
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request: Request, exc: RequestValidationError):
    errors = [
        {"field": ".".join(str(p) for p in err.get("loc", [])), "message": err.get("msg", "")}
        for err in exc.errors()
    ]
    return JSONResponse(
        status_code=400,
        content={
            "success": False,
            "message": "Invalid request payload.",
            "errorCode": "VALIDATION_ERROR",
            "errors": errors,
        },
    )


@app.exception_handler(Exception)
async def generic_error_handler(_request: Request, exc: Exception):
    logger.error("Unhandled AI service error: %s", exc)
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "An unexpected error occurred in the AI service.",
            "errorCode": "INTERNAL_ERROR",
        },
    )


app.include_router(health.router)
app.include_router(chat.router)
app.include_router(leaf_analysis.router)
