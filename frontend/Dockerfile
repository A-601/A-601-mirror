FROM node:20-slim

WORKDIR /app

# 캐시 효율성을 위해 패키지 파일 먼저 복사
COPY package*.json ./

# 의존성 설치 
# --legacy-peer-deps: 의존성 버전 충돌 무시 (특히 복잡한 라이브러리 사용 시 유용)
RUN npm install --legacy-peer-deps

COPY . .

EXPOSE 5173

# Vite 개발 서버 실행 (--host 0.0.0.0 바인딩)
CMD ["npm", "run", "dev", "--", "--host"]
