# miniforge3 환경에서 실행

# 1. 현재 가상환경 비활성화
conda deactivate

# 3. 가상환경 다시 생성 (Python 3.11 권장)
conda create -n ai_game python=3.11 -y

# 3.1 git bash용 만약 해당 폴더 위치에 설정이 있으면 사용
source C:/Users/SSAFY/miniforge3/Scripts/activate ai_game || echo "⚠️ miniforge3 미설치"

# 4. 활성화
conda activate ai_game

# 5. 패키지 재설치
pip install -r requirements.txt

# 6. 시작 명령어
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload