from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.services.classifier import preprocess_vi_text


class RAGRetriever:
    """Bộ lập chỉ mục & truy xuất tri thức phòng khám (clinic_info.md, specialties_guide.json, faq_booking.json)."""

    def __init__(self, rag_dir: Path, top_k: int = 3) -> None:
        self.rag_dir = rag_dir
        self.top_k = top_k
        self.chunks: list[dict] = []
        self.specialty_map: dict[str, dict] = {}
        self.vectorizer: TfidfVectorizer | None = None
        self.matrix = None

    def build_index(self) -> int:
        chunks: list[dict] = []
        specialty_map: dict[str, dict] = {}

        # 1. clinic_info.md
        clinic_path = self.rag_dir / "clinic_info.md"
        if clinic_path.exists():
            clinic_md = clinic_path.read_text(encoding="utf-8")
            for section in clinic_md.split("\n## "):
                sec = section.strip()
                if not sec:
                    continue
                title = sec.splitlines()[0].lstrip("# ").strip()
                chunks.append(
                    {
                        "source": "clinic_info.md",
                        "specialty_code": "ALL",
                        "title": title,
                        "content": sec,
                    }
                )

        # 2. specialties_guide.json
        spec_path = self.rag_dir / "specialties_guide.json"
        if spec_path.exists():
            spec_data = json.loads(spec_path.read_text(encoding="utf-8"))
            for spec in spec_data.get("specialties", []):
                code = spec["specialty_code"]
                specialty_map[code] = spec
                doctors_summary = "; ".join(
                    f"{d['degree']} {d['full_name']} ({d['experience_years']} năm KN, phòng {d['room_number']}, phí {d['consultation_fee']:,}đ)"
                    for d in spec.get("doctors", [])
                )
                content = (
                    f"Chuyên khoa {spec['specialty_name']} ({spec['floor']}, phòng {', '.join(spec['rooms'])}, "
                    f"phí khám {spec['fee_range_vnd']}). Phạm vi: {spec['scope']} "
                    f"Triệu chứng thường gặp: {'; '.join(spec.get('common_symptoms', []))}. "
                    f"Lưu ý chuẩn bị trước khám: {' '.join(spec.get('preparation_tips', []))} "
                    f"Bác sĩ phụ trách: {doctors_summary}."
                )
                chunks.append(
                    {
                        "source": "specialties_guide.json",
                        "specialty_code": code,
                        "title": f"Hướng dẫn chuyên khoa {spec['specialty_name']}",
                        "content": content,
                    }
                )

        # 3. faq_booking.json
        faq_path = self.rag_dir / "faq_booking.json"
        if faq_path.exists():
            faq_data = json.loads(faq_path.read_text(encoding="utf-8"))
            for faq in faq_data.get("faqs", []):
                chunks.append(
                    {
                        "source": "faq_booking.json",
                        "specialty_code": "ALL",
                        "title": faq["question"],
                        "content": f"Hỏi: {faq['question']} Trả lời: {faq['answer']}",
                    }
                )

        self.chunks = chunks
        self.specialty_map = specialty_map
        self.vectorizer = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
        self.matrix = self.vectorizer.fit_transform([preprocess_vi_text(c["content"]) for c in chunks])
        return len(self.chunks)

    def get_specialty_info(self, specialty_code: str) -> dict:
        return self.specialty_map.get(specialty_code) or self.specialty_map.get("NOI_TONG_QUAT") or {
            "specialty_code": specialty_code,
            "specialty_name": "Nội tổng quát",
            "floor": "Tầng 1",
            "rooms": ["P101", "P102"],
            "fee_range_vnd": "200.000 - 250.000 VNĐ",
            "scope": "Khám tổng quát và sàng lọc bệnh lý nội khoa.",
            "preparation_tips": [
                "Mang theo CCCD và đến sớm trước giờ hẹn 15 phút để làm thủ tục tiếp đón."
            ],
        }

    def retrieve(self, query: str, predicted_code: str, top_k: int | None = None) -> list[dict]:
        if self.vectorizer is None or self.matrix is None:
            self.build_index()
        k = top_k or self.top_k
        q_vec = self.vectorizer.transform([preprocess_vi_text(query)])
        sims = cosine_similarity(q_vec, self.matrix).flatten()
        boosted = np.array(
            [
                sims[i] + (0.25 if self.chunks[i]["specialty_code"] == predicted_code else 0.0)
                for i in range(len(self.chunks))
            ]
        )
        top_indices = np.argsort(boosted)[::-1][:k]
        return [self.chunks[int(i)] for i in top_indices]
