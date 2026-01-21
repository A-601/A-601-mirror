FROM nginx:alpine

# 1. 내부용 nginx.conf를 컨테이너 설정으로 덮어쓰기
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 2. 젠킨스가 빌드한 결과물(dist 폴더)을 Nginx 서빙 경로로 복사
COPY dist /usr/share/nginx/html

# 80 포트 노출 (메인 Nginx가 여기로 접속함)
EXPOSE 80

# Nginx 실행
CMD ["nginx", "-g", "daemon off;"]