# 경량화된 Python 3.11 이미지 사용
FROM python:3.11-slim

WORKDIR /app

# 1. 시스템 의존성 설치
# - libsndfile1: librosa (오디오 처리) 필수 의존성
# - build-essential: 일부 Python 패키지 컴파일용 (필요시 추가)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libsndfile1 \
    && rm -rf /var/lib/apt/lists/*

# 2. Python 패키지 설치
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 3. 소스 코드 복사
COPY . .

# 4. FastAPI 실행
# 운영 환경에서는 reload 옵션 제거 (docker-compose에서 오버라이드 가능)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]