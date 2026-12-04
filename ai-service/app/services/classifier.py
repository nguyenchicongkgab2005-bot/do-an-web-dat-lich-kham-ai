from __future__ import annotations

import re
import unicodedata
from pathlib import Path

import joblib
import numpy as np

NOISE_PATTERN = re.compile(r"[^\w\s,./-]", flags=re.UNICODE)
SPACE_PATTERN = re.compile(r"\s+")


def preprocess_vi_text(text: str) -> str:
    cleaned = unicodedata.normalize("NFC", text or "").lower()
    cleaned = NOISE_PATTERN.sub(" ", cleaned).replace("_", " ")
    return SPACE_PATTERN.sub(" ", cleaned).strip(" ,.-/")


class SpecialtyClassifier:
    """Bộ phân loại triệu chứng tiếng Việt vào 8 chuyên khoa (Scikit-learn)."""

    def __init__(self, model_path: Path, confidence_threshold: float = 0.45) -> None:
        self.model_path = model_path
        self.confidence_threshold = confidence_threshold
        self.model_name: str = "unknown"
        self.pipeline = None
        self.code_to_name: dict[str, str] = {}
        self.test_accuracy: float | None = None
        self.test_macro_f1: float | None = None

    def load(self) -> None:
        if not self.model_path.exists():
            raise FileNotFoundError(f"Không tìm thấy mô hình huấn luyện: {self.model_path}")
        bundle = joblib.load(self.model_path)
        self.model_name = bundle.get("model_name", "TF-IDF + LinearSVC")
        self.pipeline = bundle["pipeline"]
        self.code_to_name = bundle.get("code_to_name", {})
        self.test_accuracy = bundle.get("test_accuracy")
        self.test_macro_f1 = bundle.get("test_macro_f1")

    def predict(self, symptom_text: str) -> dict:
        if self.pipeline is None:
            self.load()

        cleaned = preprocess_vi_text(symptom_text)
        probs = self.pipeline.predict_proba([cleaned])[0]
        classes = list(self.pipeline.classes_)
        order = np.argsort(probs)[::-1]

        top_idx = int(order[0])
        predicted_code = classes[top_idx]
        confidence = float(probs[top_idx])
        low_confidence = confidence < self.confidence_threshold

        # Theo SRS mục 3.3: nếu confidence < 0.45 -> định hướng an toàn sang Nội tổng quát
        effective_code = "NOI_TONG_QUAT" if low_confidence else predicted_code

        top_candidates = [
            {
                "specialtyCode": classes[int(i)],
                "specialtyName": self.code_to_name.get(classes[int(i)], classes[int(i)]),
                "confidence": round(float(probs[int(i)]), 4),
            }
            for i in order[:3]
        ]

        return {
            "cleaned_text": cleaned,
            "specialty_code": effective_code,
            "specialty_name": self.code_to_name.get(effective_code, effective_code),
            "confidence": round(confidence, 4),
            "low_confidence": low_confidence,
            "top_candidates": top_candidates,
        }
