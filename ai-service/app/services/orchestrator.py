from __future__ import annotations

from collections import OrderedDict
import copy
import time

from app.config import CONFIDENCE_THRESHOLD, MEDICAL_DISCLAIMER, MODEL_PATH, RAG_DIR
from app.services.advisor import GeminiAdvisor
from app.services.classifier import SpecialtyClassifier, preprocess_vi_text
from app.services.rag import RAGRetriever

RED_FLAG_KEYWORDS = [
    "đau thắt ngực dữ dội",
    "đau ngực dữ dội",
    "khó thở dữ dội",
    "khó thở cấp",
    "đột quỵ",
    "liệt nửa người",
    "yếu liệt",
    "méo miệng",
    "nói ngọng đột ngột",
    "co giật",
    "ngất xỉu",
    "nôn ra máu",
    "ho ra máu nhiều",
    "chảy máu không cầm",
    "tím tái",
    "tự tử",
    "tự hại",
]


class AIServiceOrchestrator:
    """Điều phối luồng Hybrid AI: Red-Flag 115 -> Scikit-learn -> RAG -> Gemini / Fallback + LRU Cache."""

    def __init__(self, cache_max_size: int = 256) -> None:
        self.classifier = SpecialtyClassifier(MODEL_PATH, confidence_threshold=CONFIDENCE_THRESHOLD)
        self.rag = RAGRetriever(RAG_DIR, top_k=3)
        self.advisor = GeminiAdvisor()
        self.cache_max_size = cache_max_size
        self._cache: OrderedDict[str, dict] = OrderedDict()
        self._rag_version: int = 1

    def startup(self) -> None:
        self.classifier.load()
        self.rag.build_index()
        # G4.2: Pre-warm pipeline ML & RAG ngay lúc khởi động để loại bỏ độ trễ cold-start ở request đầu
        self.classifier.predict("đau đầu mệt mỏi kéo dài")
        self.rag.retrieve("đau đầu mệt mỏi", "NOI_TONG_QUAT", top_k=3)

    def reindex_knowledge_base(self) -> int:
        count = self.rag.build_index()
        self._rag_version += 1
        self._cache.clear()
        return count

    def check_emergency_red_flags(self, text: str) -> str | None:
        cleaned = preprocess_vi_text(text)
        for kw in RED_FLAG_KEYWORDS:
            if kw in cleaned:
                return kw
        return None

    def _get_cached(self, key: str) -> dict | None:
        if key in self._cache:
            self._cache.move_to_end(key)
            return copy.deepcopy(self._cache[key])
        return None

    def _put_cached(self, key: str, value: dict) -> None:
        self._cache[key] = copy.deepcopy(value)
        self._cache.move_to_end(key)
        if len(self._cache) > self.cache_max_size:
            self._cache.popitem(last=False)

    def consult(self, symptom_text: str) -> dict:
        t0 = time.perf_counter()
        normalized_key = f"v{self._rag_version}:{preprocess_vi_text(symptom_text)}"

        # Bước 0 (G4.2): Kiểm tra LRU Cache cho các câu triệu chứng lặp lại
        cached = self._get_cached(normalized_key)
        if cached is not None:
            total_ms = round((time.perf_counter() - t0) * 1000, 2)
            cached["cacheHit"] = True
            cached["timingsMs"] = {"mlMs": 0.0, "ragMs": 0.0, "llmMs": 0.0, "totalMs": total_ms}
            return cached

        # Bước 1: Kiểm tra dấu hiệu cấp cứu 115
        matched_emergency = self.check_emergency_red_flags(symptom_text)
        if matched_emergency:
            total_ms = round((time.perf_counter() - t0) * 1000, 2)
            return {
                "isEmergency": True,
                "specialtyCode": None,
                "specialtyName": "CẤP CỨU KHẨN CẤP (115)",
                "confidence": 1.0,
                "fallbackLevel": 0,
                "generationMode": "RED_FLAG_SAFETY",
                "cacheHit": False,
                "ragSources": ["clinic_info.md", "faq_booking.json"],
                "adviceText": (
                    f'Phát hiện dấu hiệu nguy hiểm cấp tính ("{matched_emergency}"). '
                    "Đây là tình huống cần cấp cứu y tế khẩn cấp, KHÔNG phù hợp để chờ đặt lịch khám ngoại trú thông thường."
                ),
                "emergencyActions": [
                    "Gọi ngay tổng đài cấp cứu 115 hoặc nhờ người thân đưa đến khoa Cấp cứu bệnh viện gần nhất.",
                    "Giữ người bệnh nằm/ngồi yên tại nơi thoáng khí, không tự lái xe đến bệnh viện.",
                    "Hotline hỗ trợ khẩn phòng khám: 1900 6868.",
                ],
                "preparationTips": [],
                "disclaimer": MEDICAL_DISCLAIMER,
                "timingsMs": {"mlMs": 0.0, "ragMs": 0.0, "llmMs": 0.0, "totalMs": total_ms},
            }

        # Bước 2: Phân loại chuyên khoa bằng Scikit-learn (NFR-AI-01: < 100ms)
        t_ml = time.perf_counter()
        pred = self.classifier.predict(symptom_text)
        ml_ms = round((time.perf_counter() - t_ml) * 1000, 2)

        spec_code = pred["specialty_code"]
        confidence = pred["confidence"]
        spec_info = self.rag.get_specialty_info(spec_code)

        # Bước 3: Truy xuất ngữ cảnh RAG từ 3 tệp tri thức (NFR-AI-02: < 200ms)
        t_rag = time.perf_counter()
        rag_chunks = self.rag.retrieve(symptom_text, spec_code, top_k=3)
        rag_ms = round((time.perf_counter() - t_rag) * 1000, 2)
        rag_sources = list(dict.fromkeys(c["source"] for c in rag_chunks))

        # Bước 4: Sinh câu trả lời bằng Gemini API hoặc Fallback Cấp 1
        t_llm = time.perf_counter()
        advice_text, fallback_level, generation_mode = self.advisor.generate_advice(
            symptom_text=symptom_text,
            spec_info=spec_info,
            confidence=confidence,
            rag_chunks=rag_chunks,
            low_confidence=pred["low_confidence"],
        )
        llm_ms = round((time.perf_counter() - t_llm) * 1000, 2)
        total_ms = round((time.perf_counter() - t0) * 1000, 2)

        result = {
            "isEmergency": False,
            "specialtyCode": spec_code,
            "specialtyName": spec_info["specialty_name"],
            "confidence": confidence,
            "topCandidates": pred["top_candidates"],
            "fallbackLevel": fallback_level,
            "generationMode": generation_mode,
            "cacheHit": False,
            "ragSources": rag_sources,
            "adviceText": advice_text,
            "emergencyActions": [],
            "preparationTips": spec_info.get("preparation_tips", []),
            "disclaimer": MEDICAL_DISCLAIMER,
            "timingsMs": {"mlMs": ml_ms, "ragMs": rag_ms, "llmMs": llm_ms, "totalMs": total_ms},
        }
        self._put_cached(normalized_key, result)
        return result
