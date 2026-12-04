from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from app.config import INTERNAL_API_KEY
from app.services.orchestrator import AIServiceOrchestrator

orchestrator = AIServiceOrchestrator()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    orchestrator.startup()
    yield


app = FastAPI(
    title="MedAI Clinic — AI Consultation Service (G3.2)",
    description="Dịch vụ AI độc lập: Red-Flag 115 + Scikit-learn (8 chuyên khoa) + RAG (3 tệp tri thức) + Gemini API / Fallback.",
    version="1.0.0",
    lifespan=lifespan,
)


class ConsultRequest(BaseModel):
    symptom_text: str = Field(..., min_length=5, max_length=500, description="Mô tả triệu chứng tiếng Việt")


def _verify_internal_key(x_internal_api_key: str | None) -> None:
    if INTERNAL_API_KEY and x_internal_api_key != INTERNAL_API_KEY:
        raise HTTPException(status_code=403, detail="Sai hoặc thiếu X-Internal-API-Key.")


@app.get("/health")
def health():
    return {
        "status": "OK",
        "modelName": orchestrator.classifier.model_name,
        "testAccuracy": orchestrator.classifier.test_accuracy,
        "testMacroF1": orchestrator.classifier.test_macro_f1,
        "ragChunks": len(orchestrator.rag.chunks),
        "geminiConfigured": orchestrator.advisor.is_gemini_configured,
    }


@app.post("/internal/ai/consult")
def consult_internal(
    payload: ConsultRequest,
    x_internal_api_key: str | None = Header(default=None),
):
    _verify_internal_key(x_internal_api_key)
    return orchestrator.consult(payload.symptom_text)


@app.post("/internal/ai/reindex")
def reindex_rag(x_internal_api_key: str | None = Header(default=None)):
    _verify_internal_key(x_internal_api_key)
    count = orchestrator.reindex_knowledge_base()
    return {"status": "REINDEXED", "ragChunks": count}
