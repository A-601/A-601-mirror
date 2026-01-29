from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.ai_judge import judge_service

router = APIRouter(prefix="/api/games", tags=["judge"])

from typing import List

class Plea(BaseModel):
    userId: int
    nickname: str
    message: str

class JudgeRequest(BaseModel):
    roomId: str
    day: int
    pleas: List[Plea]

class JudgeResponse(BaseModel):
    eliminatedUserNickname: str
    confidence: float
    summary: List[str]

@router.post("/judgeCreate", response_model=JudgeResponse)
async def get_judgment(request: JudgeRequest):
    try:
        # AI 판사 호출
        result = judge_service.judge_case(request.roomId, request.day, request.pleas)
        return result
    except Exception as e:
        print(f"Error serving AI judgment: {e}")
        raise HTTPException(status_code=500, detail=str(e))
