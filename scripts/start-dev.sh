#!/bin/bash
# 1. 백엔드 빌드 (JAR 생성)
echo "☕ Building Backend JAR..."
cd backend
./gradlew clean bootJar
cd ..

# 2. Docker Compose 실행
echo "🐳 Starting Docker Containers..."
docker-compose -f docker-compose.dev.yml up --build