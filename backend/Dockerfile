# 1. Build Stage
FROM amazoncorretto:17-alpine AS build
WORKDIR /app

# 로컬에서 빌드된 JAR 파일 복사
# 사전에 ./gradlew clean bootJar 실행 필요
COPY build/libs/*.jar app.jar

EXPOSE 8080
CMD ["java", "-jar", "app.jar"]