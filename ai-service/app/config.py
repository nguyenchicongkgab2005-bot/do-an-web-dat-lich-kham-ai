from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = AI_SERVICE_DIR.parent

# Nạp .env từ ai-service/.env hoặc gốc dự án
load_dotenv(AI_SERVICE_DIR / ".env")
load_dotenv(ROOT_DIR / ".env")

MODEL_PATH = AI_SERVICE_DIR / "models" / "specialty_classifier_baseline.joblib"
RAG_DIR = AI_SERVICE_DIR / "data" / "rag"

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip() or "gemini-2.0-flash"
INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY", "dev_internal_secret_key_change_me").strip()
CONFIDENCE_THRESHOLD = float(os.getenv("AI_CONFIDENCE_THRESHOLD", "0.45"))
GEMINI_TIMEOUT_SEC = float(os.getenv("GEMINI_TIMEOUT_SEC", "10.0"))

MEDICAL_DISCLAIMER = (
    "Thông tin từ trợ lý AI chỉ mang tính chất tham khảo và định hướng chuyên khoa, "
    "không thay thế chẩn đoán hay chỉ định điều trị của bác sĩ chuyên môn."
)
