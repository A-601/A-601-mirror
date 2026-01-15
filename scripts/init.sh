#!/bin/bash
echo "🚀 Project (E-236) 초기화를 시작합니다..."

# 1. .env 파일 생성
if [ ! -f .env ]; then
  cat > .env <<EOF
# --- Common Secrets ---
PROJECT_NAME=project

# [LiveKit] OpenVidu v3 Base
LIVEKIT_API_KEY=devkey
LIVEKIT_API_SECRET=secret
LIVEKIT_URL=ws://localhost:7880

# [OpenAI]
OPENAI_API_KEY=your_openai_key_here

# [Database - MySQL]
MYSQL_DATABASE=project
MYSQL_ROOT_PASSWORD=root
MYSQL_USER=user
MYSQL_PASSWORD=password
# Prod Override
RDS_ENDPOINT=project-db.xxx.ap-northeast-2.rds.amazonaws.com

# [Redis]
REDIS_HOST=localhost
REDIS_PORT=6379

# [Object Storage - MinIO/AWS S3]
MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=minioadmin
S3_ENDPOINT=http://localhost:9000
S3_BUCKET_NAME=project-bucket
AWS_ACCESS_KEY=minioadmin
AWS_SECRET_KEY=minioadmin
AWS_REGION=ap-northeast-2

# [Domain]
DOMAIN_NAME=your-domain.com

# [JWT]
JWT_SECRET=c3JmaWdkc2hmc2Rqa2Zoc2Rma2phc2Rua2puYXNkbmtqZm5za2RmbmFrc2RuZmtjanNhZG5m
JWT_ACCESS_EXPIRATION=3600000
JWT_REFRESH_EXPIRATION=86400000
EOF
  echo "✅ .env 파일 생성됨. (필요 시 키 값을 수정하세요)"
else
  echo "ℹ️ .env 파일이 이미 존재합니다. (생성 건너뜀)"
fi

# 2. Frontend 의존성 설치
echo "📦 [Frontend] NPM 패키지 설치 중..."
if [ -d "frontend" ]; then
  cd frontend
  npm install
  cd ..
else
  echo "⚠️ frontend 폴더를 찾을 수 없습니다."
fi

# 3. Backend 의존성 설치 (테스트 제외)
echo "📦 [Backend] Gradle 의존성 다운로드 중..."
if [ -d "backend" ]; then
  cd backend
  # [중요] 실행 권한 부여
  chmod +x gradlew
  # [중요] 빌드(build) 대신 의존성만 다운로드하거나, 테스트 없이(-x test) 컴파일만 수행
  # 이렇게 해야 DB가 꺼져있어도 실패하지 않음
  ./gradlew dependencies --no-daemon || echo "⚠️ Gradle 실행 중 경고 발생 (무시 가능)"
  cd ..
else
  echo "⚠️ backend 폴더를 찾을 수 없습니다."
fi

# 4. AI 의존성 설치 (로컬 Python 환경용 - 선택 사항)
echo "📦 [AI] Python 패키지 설치 중 (로컬 Python이 설치된 경우)..."
if [ -d "ai" ] && command -v pip &> /dev/null; then
  cd ai
  pip install -r requirements.txt || echo "⚠️ pip install 실패 (가상환경이 없거나 Python 미설치)"
  cd ..
else
  echo "ℹ️ ai 폴더가 없거나 pip 명령어가 없어 건너뜁니다."
fi

echo "✨ 초기화 완료! ./scripts/start-dev.sh 로 개발을 시작하세요."