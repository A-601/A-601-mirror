import os
from dotenv import load_dotenv

# .env 파일 로드 (개발 환경 편의를 위해)
load_dotenv()

class Settings:
    # GMS (SSAFY Gateway) 설정
    GMS_KEY: str = os.getenv("GMS_KEY", "")
    OPENAI_BASE_URL: str = os.getenv("OPENAI_BASE_URL", "https://gms.ssafy.io/gmsapi/api.openai.com/v1")
    
    # 모델 설정 (GMS 지원 모델)
    OPENAI_MODEL: str = "gpt-5.2" 

settings = Settings()
