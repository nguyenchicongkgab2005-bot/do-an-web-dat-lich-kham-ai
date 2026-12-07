FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir \
    fastapi>=0.115.0 \
    uvicorn>=0.32.0 \
    pydantic>=2.9.0 \
    scikit-learn>=1.5.0 \
    joblib>=1.4.0 \
    python-dotenv>=1.0.1 \
    google-genai>=1.0.0

COPY app ./app
COPY data/rag ./data/rag
COPY models ./models

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
