from fastapi import FastAPI
from app.core.preprocess import DataPreprocessor

app = FastAPI(title="Project A - AI & Preprocessing Server")

@app.get("/")
def read_root():
    return {
        "status": "online", 
        "service": "AI & Data Preprocessing"
    }

@app.get("/health")
def health_check():
    return {"status": "ok"}