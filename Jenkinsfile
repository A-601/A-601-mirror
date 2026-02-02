pipeline {
    agent any
    tools {
        nodejs 'Node.js 20'
    }
    
    // ───────────────────────────────────────────────────────────
    // 환경 변수 (Jenkins Credentials)
    // ───────────────────────────────────────────────────────────
    environment {
        // Database (MySQL/RDS)
        MYSQL_HOST = credentials('MYSQL_HOST')
        MYSQL_PORT = credentials('MYSQL_PORT')
        MYSQL_DB_NAME = credentials('MYSQL_DB_NAME')
        MYSQL_USER = credentials('MYSQL_USER')
        MYSQL_PASSWORD = credentials('MYSQL_PASSWORD')
        
        // Redis
        REDIS_HOST = credentials('REDIS_HOST')
        REDIS_PORT = credentials('REDIS_PORT')
        REDIS_PASSWORD = credentials('REDIS_PASSWORD')

        // JWT
        JWT_SECRET = credentials('JWT_SECRET')
        JWT_ACCESS_EXPIRATION = '3600000'
        JWT_REFRESH_EXPIRATION = '86400000'

        // LiveKit
        LIVEKIT_API_KEY = credentials('LIVEKIT_API_KEY')
        LIVEKIT_API_SECRET = credentials('LIVEKIT_API_SECRET') 
        DOMAIN_NAME = credentials('DOMAIN_NAME') 
        LIVEKIT_URL_PUBLIC = credentials('LIVEKIT_URL_PUBLIC')
        LIVEKIT_URL = credentials('LIVEKIT_URL')
        LIVEKIT_URL_FRONT = credentials('LIVEKIT_URL_FRONT')

        // Email
        SPRING_MAIL_HOST = 'smtp.gmail.com'
        SPRING_MAIL_PORT = '587'
        SPRING_MAIL_USERNAME = credentials('SPRING_MAIL_USERNAME')
        SPRING_MAIL_PASSWORD = credentials('SPRING_MAIL_PASSWORD')

        // Google Auth
        GOOGLE_CLIENT_ID = credentials('GOOGLE_CLIENT_ID')
        GOOGLE_CLIENT_SECRET = credentials('GOOGLE_CLIENT_SECRET')

        // AI Service
        AI_SERVER_URL=credentials('AI_SERVER_URL')
        GMS_KEY = credentials('GMS_KEY')
        OPENAI_BASE_URL = credentials('OPENAI_BASE_URL')
    }
    
    stages {
        // ═══════════════════════════════════════════════════════
        // Stage 1: 코드 체크아웃
        // ═══════════════════════════════════════════════════════
        stage('Checkout') {
            steps {
                checkout scm
                echo "✅ 코드 체크아웃 완료"
                echo "   Branch: ${env.GIT_BRANCH}"
            }
        }
        
        // ═══════════════════════════════════════════════════════
        // Stage 2: Frontend 빌드
        // ═══════════════════════════════════════════════════════
        stage('Build Frontend') {
            steps {
                dir('frontend') {
                    sh '''
                        echo "📝 [FE] 환경변수 생성..."
                        cat > .env.production << EOF
VITE_API_URL=
VITE_API_BASE_URL=
VITE_WS_URL=/ws-stomp
VITE_LIVEKIT_URL=${LIVEKIT_URL_PUBLIC}
VITE_GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID}
EOF
                        
                        echo "📦 [FE] npm 설치..."
                        npm ci --legacy-peer-deps
                        
                        echo "🔨 [FE] 빌드..."
                        npm run build
                    '''
                    echo "✅ [FE] 빌드 완료"
                }
            }
        }
        
        // ═══════════════════════════════════════════════════════
        // Stage 3: Backend 빌드
        // ═══════════════════════════════════════════════════════
        stage('Build Backend') {
            steps {
                dir('backend') {
                    sh '''
                        echo "🔨 [BE] Gradle 빌드..."
                        chmod +x gradlew
                        ./gradlew clean bootJar -x test --no-daemon
                    '''
                    echo "✅ [BE] 빌드 완료"
                }
            }
        }
        
        // ═══════════════════════════════════════════════════════
        // Stage 4: Docker Compose 배포
        // ═══════════════════════════════════════════════════════
        stage('Deploy') {
            steps {

                sh '''
                    echo "📝 .env 파일 생성..."
                    cat > .env << EOF
RDS_ENDPOINT=${MYSQL_HOST}
RDS_USERNAME=${MYSQL_USER}
RDS_PASSWORD=${MYSQL_PASSWORD}
MYSQL_HOST=${MYSQL_HOST}
MYSQL_PORT=${MYSQL_PORT}
MYSQL_DATABASE=${MYSQL_DB_NAME}
MYSQL_USER=${MYSQL_USER}
MYSQL_PASSWORD=${MYSQL_PASSWORD}
REDIS_HOST=${REDIS_HOST}
REDIS_PORT=${REDIS_PORT}
REDIS_PASSWORD=${REDIS_PASSWORD}
JWT_SECRET=${JWT_SECRET}
JWT_ACCESS_EXPIRATION=${JWT_ACCESS_EXPIRATION}
JWT_REFRESH_EXPIRATION=${JWT_REFRESH_EXPIRATION}
LIVEKIT_API_KEY=${LIVEKIT_API_KEY}
LIVEKIT_API_SECRET=${LIVEKIT_API_SECRET}
LIVEKIT_URL=${LIVEKIT_URL}
LIVEKIT_URL_FRONT=${LIVEKIT_URL_FRONT}
DOMAIN_NAME=${DOMAIN_NAME}
SPRING_MAIL_HOST=${SPRING_MAIL_HOST}
SPRING_MAIL_PORT=${SPRING_MAIL_PORT}
SPRING_MAIL_USERNAME=${SPRING_MAIL_USERNAME}
SPRING_MAIL_PASSWORD=${SPRING_MAIL_PASSWORD}
GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID}
GOOGLE_CLIENT_SECRET=${GOOGLE_CLIENT_SECRET}
GMS_KEY=${GMS_KEY}
OPENAI_BASE_URL=${OPENAI_BASE_URL}
AI_SERVER_URL=${AI_SERVER_URL}
EOF
                    
                    echo "🐳 Docker Compose 배포..."

                    echo "🛑 기존 컨테이너 정리..."
                    docker ps -a --format "{{.Names}}" | grep -E "backend|frontend|ai" | xargs -r docker rm -f
                    
                    # 기존 컨테이너 중 배포 대상만 재시작
                    docker-compose -f docker-compose.prod.yml --env-file .env up -d --build backend frontend ai portainer 
                    
                    echo "🧹 이미지 정리..."
                    docker image prune -f
                '''
                echo "✅ 배포 완료"
            }
        }
        
        // ═══════════════════════════════════════════════════════
        // Stage 6: 헬스체크
        // ═══════════════════════════════════════════════════════
        stage('Health Check') {
            steps {
                sh '''
                    echo "⏳ 10초 대기..."
                    sleep 10
                    
                    echo "🔍 컨테이너 상태:"
                    docker-compose -f docker-compose.prod.yml ps
                '''
            }
        }
    }
    
    // ───────────────────────────────────────────────────────────
    // Post Actions
    // ───────────────────────────────────────────────────────────
    post {
        success {
            echo "✅ 빌드 #${BUILD_NUMBER} 배포 성공!"
        }
        failure {
            echo "❌ 빌드 #${BUILD_NUMBER} 배포 실패!"
        }
        always {
            cleanWs()
        }
    }
}
