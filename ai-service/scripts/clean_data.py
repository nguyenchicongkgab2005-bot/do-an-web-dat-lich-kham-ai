"""
Script làm sạch bộ dữ liệu triệu chứng - chuyên khoa tiếng Việt (Mốc G2.1).

Đầu vào : ai-service/data/raw/symptoms_raw.csv
Đầu ra  : ai-service/data/symptoms_specialty_vi.csv

Các bước xử lý:
1. Chuẩn hóa Unicode sang dạng NFC.
2. Chuyển văn bản triệu chứng về chữ thường (lowercase).
3. Loại bỏ ký tự nhiễu (#, *, @, !, ?, ký tự điều khiển) nhưng giữ số liệu y tế (38.5, 155/95, L4-L5).
4. Xóa khoảng trắng thừa ở đầu/cuối và giữa các từ.
5. Kiểm tra hợp lệ 8 nhãn chuyên khoa chuẩn SRS và loại bỏ các bản ghi trùng lặp.
6. Kiểm tra độ cân bằng nhãn và xuất báo cáo thống kê.
"""

from __future__ import annotations

import csv
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

# Đảm bảo hiển thị tiếng Việt có dấu trên terminal Windows
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

VALID_SPECIALTIES: dict[str, str] = {
    "NOI_TONG_QUAT": "Nội tổng quát",
    "TIM_MACH": "Tim mạch",
    "TAI_MUI_HONG": "Tai - Mũi - Họng",
    "DA_LIEU": "Da liễu",
    "TIEU_HOA": "Tiêu hóa",
    "CO_XUONG_KHOP": "Cơ xương khớp",
    "THAN_KINH": "Thần kinh",
    "NHI_KHOA": "Nhi khoa",
}

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_CSV_PATH = BASE_DIR / "data" / "raw" / "symptoms_raw.csv"
CLEAN_CSV_PATH = BASE_DIR / "data" / "symptoms_specialty_vi.csv"

# Ký tự nhiễu cần loại bỏ (giữ lại chữ Unicode, số, khoảng trắng, dấu phẩy, chấm, gạch ngang, gạch chéo)
NOISE_CHAR_PATTERN = re.compile(r"[^\w\s,./-]", flags=re.UNICODE)
MULTI_PUNCT_PATTERN = re.compile(r"([,./-])\1+")
SPACE_BEFORE_PUNCT_PATTERN = re.compile(r"\s+([,])")
MULTI_SPACE_PATTERN = re.compile(r"\s+")


def clean_symptom_text(text: str) -> str:
    """Chuẩn hóa câu mô tả triệu chứng tiếng Việt."""
    if not text:
        return ""
    # 1. Chuẩn hóa Unicode NFC và lowercase
    normalized = unicodedata.normalize("NFC", text).lower()
    # 2. Xóa ký tự nhiễu (###, ***, @@@, !!!, ???, ...) và thay bằng khoảng trắng
    normalized = NOISE_CHAR_PATTERN.sub(" ", normalized)
    # 3. Xóa dấu gạch dưới nếu có (\w bao gồm '_')
    normalized = normalized.replace("_", " ")
    # 4. Gom dấu câu lặp liên tiếp và chuẩn hóa khoảng trắng
    normalized = MULTI_PUNCT_PATTERN.sub(r"\1", normalized)
    normalized = SPACE_BEFORE_PUNCT_PATTERN.sub(r"\1", normalized)
    normalized = MULTI_SPACE_PATTERN.sub(" ", normalized).strip()
    # 5. Xóa dấu câu dư ở đầu hoặc cuối câu
    normalized = normalized.strip(" ,.-/")
    return normalized


def clean_keywords(keywords: str) -> str:
    """Chuẩn hóa danh sách từ khóa phân tách bởi dấu chấm phẩy."""
    if not keywords:
        return ""
    parts = []
    seen_kw = set()
    for raw_kw in unicodedata.normalize("NFC", keywords).lower().split(";"):
        kw = MULTI_SPACE_PATTERN.sub(" ", raw_kw).strip(" ,.-/")
        if kw and kw not in seen_kw:
            seen_kw.add(kw)
            parts.append(kw)
    return "; ".join(parts)


def run_cleaning() -> None:
    if not RAW_CSV_PATH.exists():
        raise FileNotFoundError(f"Không tìm thấy tệp dữ liệu thô: {RAW_CSV_PATH}")

    raw_count = 0
    invalid_label_count = 0
    empty_text_count = 0
    modified_text_count = 0
    duplicate_count = 0

    seen_texts: set[str] = set()
    cleaned_rows: list[dict[str, str | int]] = []
    raw_label_counter: Counter[str] = Counter()
    clean_label_counter: Counter[str] = Counter()

    with RAW_CSV_PATH.open("r", encoding="utf-8-sig", newline="") as infile:
        reader = csv.DictReader(infile)
        for row in reader:
            raw_count += 1
            raw_text = row.get("symptom_text", "")
            specialty_code = unicodedata.normalize(
                "NFC", (row.get("specialty_code") or "").strip().upper()
            )
            raw_label_counter[specialty_code] += 1

            if specialty_code not in VALID_SPECIALTIES:
                invalid_label_count += 1
                continue

            cleaned_text = clean_symptom_text(raw_text)
            if len(cleaned_text) < 5:
                empty_text_count += 1
                continue

            if cleaned_text != raw_text:
                modified_text_count += 1

            if cleaned_text in seen_texts:
                duplicate_count += 1
                continue

            seen_texts.add(cleaned_text)
            cleaned_rows.append(
                {
                    "id": len(cleaned_rows) + 1,
                    "symptom_text": cleaned_text,
                    "specialty_code": specialty_code,
                    "specialty_name": VALID_SPECIALTIES[specialty_code],
                    "keywords": clean_keywords(row.get("keywords", "")),
                }
            )
            clean_label_counter[specialty_code] += 1

    # Ghi tệp dữ liệu sạch
    CLEAN_CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = ["id", "symptom_text", "specialty_code", "specialty_name", "keywords"]
    with CLEAN_CSV_PATH.open("w", encoding="utf-8", newline="") as outfile:
        writer = csv.DictWriter(outfile, fieldnames=fieldnames, lineterminator="\n")
        writer.writeheader()
        writer.writerows(cleaned_rows)

    # Báo cáo thống kê chi tiết
    total_clean = len(cleaned_rows)
    counts = [clean_label_counter[code] for code in VALID_SPECIALTIES]
    min_count = min(counts) if counts else 0
    max_count = max(counts) if counts else 0
    imbalance_ratio = (max_count / min_count) if min_count > 0 else float("inf")
    balance_status = "ĐẠT (Cân bằng tốt)" if imbalance_ratio <= 1.2 else "CẢNH BÁO (Mất cân bằng)"

    print("=" * 72)
    print("BÁO CÁO LÀM SẠCH DỮ LIỆU TRIỆU CHỨNG - CHUYÊN KHOA (MỐC G2.1)")
    print("=" * 72)
    print(f"Tệp đầu vào  : {RAW_CSV_PATH}")
    print(f"Tệp đầu ra   : {CLEAN_CSV_PATH}")
    print("-" * 72)
    print(f"Tổng số dòng thô đọc được               : {raw_count}")
    print(f"Số dòng đã chuẩn hóa (Unicode/Case/Ký tự): {modified_text_count}")
    print(f"Số dòng bị loại do nhãn không hợp lệ    : {invalid_label_count}")
    print(f"Số dòng bị loại do nội dung rỗng/ngắn   : {empty_text_count}")
    print(f"Số dòng bị loại do trùng lặp            : {duplicate_count}")
    print(f"Tổng số mẫu sạch sau xử lý              : {total_clean}")
    print("-" * 72)
    print("PHÂN BỐ SỐ LƯỢNG MẪU THEO 8 CHUYÊN KHOA:")
    print(f"{'Mã chuyên khoa':<18} | {'Tên chuyên khoa':<18} | {'Thô':>4} | {'Sạch':>4} | {'Tỷ lệ':>6}")
    print("-" * 72)
    for code, name in VALID_SPECIALTIES.items():
        raw_c = raw_label_counter[code]
        clean_c = clean_label_counter[code]
        pct = (clean_c / total_clean * 100) if total_clean > 0 else 0.0
        print(f"{code:<18} | {name:<18} | {raw_c:>4} | {clean_c:>4} | {pct:>5.1f}%")
    print("-" * 72)
    print(f"Nhỏ nhất / Lớn nhất mỗi nhãn : {min_count} / {max_count}")
    print(f"Tỷ lệ chênh lệch (Max/Min)   : {imbalance_ratio:.2f} -> {balance_status}")
    print("=" * 72)


if __name__ == "__main__":
    run_cleaning()
