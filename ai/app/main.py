from fastapi import FastAPI
from app.core.preprocess import DataPreprocessor
from app.routers import judge

app = FastAPI(title="Project A - AI & Preprocessing Server")

# 라우터 등록
app.include_router(judge.router)

@app.get("/")
def read_root():
    return {
        "status": "online", 
        "service": "AI & Data Preprocessing"
    }

@app.get("/health")
def health_check():
    return {"status": "ok"}