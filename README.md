# 🌌 Project A: E-236 (S14P11A601)

> "서기 2324년, 중앙 AI가 지배하는 우주선 E-236에 오신 것을 환영합니다."

WebRTC 기반의 실시간 SF 서바이벌 마피아 게임 프로젝트입니다.

## 🛠 Tech Stack
- **Frontend:** React 18, Vite, React Bits (Framer Motion), TailwindCSS
- **Backend:** Spring Boot 3.5.9, JPA, Redis, WebSocket, Security, livekit
- **AI:** Python 3.11, FastAPI, OpenAI API 
- **Infra:** Docker Compose, AWS Lightsail + RDS/ElastiCache/S3

## 🚀 Getting Started

### 1. 사전 준비 (Prerequisites)
- Docker & Docker Compose
- Node.js 20+ (로컬 IDE용)
- Java 17 (로컬 IDE용)

### 2. 실행 방법 (Local Development)

```bash
# 1. 프로젝트 초기화 (최초 1회)
chmod +x ./scripts/*.sh
./scripts/init.sh

# 2. .env 파일 수정
# 생성된 .env 파일에 환경 변수 등을 입력하세요.

# 3. 개발 시작
# 3-a. 인프라만 실행 (AI, MySQL, Redis, LiveKit)
docker-compose up -d

# 3-b. 각 서비스 실행 (개별 터미널 사용 권장)
# Backend
cd backend && ./gradlew bootRun

# Frontend
cd frontend && npm run dev

```

### 3. 접속 정보 (로컬 기준)
| 서비스 | URL | 비고 |
|---|---|---|
| Frontend | http://localhost:5173 | React 개발 서버 |
| Backend | http://localhost:8080/swagger-ui/index.html | API 문서 |
| AI Server | http://localhost:8000/docs | AI API 문서 |
| LiveKit | http://localhost:7880 | WebRTC Media Server |
| Dozzle| https://localhost:8888 | 전체 컨테이너 Log 및 사용률 확인 |
| redis-commander | http://localhost:8081 | redis 관리 |

## ⚠️ 환경 변수 및 인프라 가이드
### 환경 변수 관리
- 모든 Secret Key는 `.env` 파일에서 관리하며 Git에 업로드하지 않습니다.
- 운영 배포 시 Jenkins 파이프라인을 통해 환경 변수가 주입됩니다.