from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError

from app.config import GEMINI_API_KEY, GEMINI_MODEL, GEMINI_TIMEOUT_SEC


class GeminiAdvisor:
    """Sinh phản hồi tư vấn tiếng Việt qua Gemini API kèm cơ chế Fallback Cấp 1 từ RAG."""

    def __init__(self) -> None:
        self.api_key = GEMINI_API_KEY
        self.model_name = GEMINI_MODEL
        self.timeout_sec = GEMINI_TIMEOUT_SEC
        self._executor = ThreadPoolExecutor(max_workers=4)

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.api_key) and self.api_key != "your_gemini_api_key_here"

    def _call_gemini(self, prompt: str) -> str:
        from google import genai

        client = genai.Client(api_key=self.api_key)
        response = client.models.generate_content(model=self.model_name, contents=prompt)
        return (response.text or "").strip()

    def build_template_fallback(self, spec_info: dict, low_confidence: bool = False) -> str:
        prefix = (
            "Vì mô tả triệu chứng còn khá tổng quát, bạn nên bắt đầu với chuyên khoa "
            if low_confidence
            else "Dựa trên mô tả triệu chứng của bạn, hệ thống gợi ý bạn nên đăng ký khám chuyên khoa "
        )
        tips = spec_info.get("preparation_tips", [])
        tip_text = " ".join(tips[:2]) if tips else "Vui lòng mang theo CCCD và đến sớm trước giờ hẹn 15 phút."
        rooms = ", ".join(spec_info.get("rooms", []))
        return (
            f"{prefix}**{spec_info['specialty_name']}** "
            f"({spec_info.get('floor', 'Tầng 1')}, phòng {rooms}, "
            f"chi phí dự kiến {spec_info.get('fee_range_vnd', '200.000 - 300.000 VNĐ')}). "
            f"Lưu ý chuẩn bị trước khi đi khám: {tip_text} "
            "Phòng khám làm việc Thứ 2 – Chủ Nhật (Sáng 08:00 – 11:30, Chiều 13:30 – 17:00). "
            "Bạn có thể chọn bác sĩ phù hợp bên dưới và nhấn 'Đặt lịch ngay'."
        )

    def generate_advice(
        self,
        symptom_text: str,
        spec_info: dict,
        confidence: float,
        rag_chunks: list[dict],
        low_confidence: bool = False,
    ) -> tuple[str, int, str]:
        """Trả về (advice_text, fallback_level, generation_mode)."""
        if self.is_gemini_configured:
            rag_context = "\n\n".join(
                f"[{c['source']} - {c['title']}]\n{c['content']}" for c in rag_chunks
            )
            prompt = (
                "Bạn là trợ lý điều hướng đặt lịch khám của Phòng khám Đa khoa MedAI Clinic.\n"
                "QUY TẮC BẮT BUỘC:\n"
                "- Chỉ sử dụng thông tin xác thực có trong NGỮ CẢNH PHÒNG KHÁM (RAG) dưới đây.\n"
                "- KHÔNG khẳng định chẩn đoán xác định bệnh lý, KHÔNG kê tên thuốc hay liều dùng.\n"
                "- Viết câu trả lời tiếng Việt tự nhiên, ngắn gọn (3-4 câu): giải thích vì sao nên khám "
                "chuyên khoa gợi ý, nêu 1-2 lưu ý chuẩn bị trước khám và mời chọn bác sĩ đặt lịch.\n\n"
                f"TRIỆU CHỨNG BỆNH NHÂN: {symptom_text}\n"
                f"CHUYÊN KHOA DỰ ĐOÁN (Scikit-learn): {spec_info['specialty_name']} ({confidence * 100:.1f}%)\n\n"
                f"NGỮ CẢNH PHÒNG KHÁM (RAG):\n{rag_context}"
            )
            try:
                future = self._executor.submit(self._call_gemini, prompt)
                advice = future.result(timeout=self.timeout_sec)
                if advice:
                    return advice, 0, "GEMINI_API"
            except (FuturesTimeoutError, Exception):
                pass

        # Fallback Cấp 1 tại AI Service (ML cục bộ + RAG cục bộ + mẫu chuẩn hóa)
        return self.build_template_fallback(spec_info, low_confidence=low_confidence), 1, "FALLBACK_RAG"
