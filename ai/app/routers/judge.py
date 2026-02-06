from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.services.ai_judge import judge_service

router = APIRouter(prefix="/api/games", tags=["judge"])

from typing import List

class Plea(BaseModel):
    userNickname: str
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
async def get_judgment(request: Request):
    import traceback
    try:
        data = await request.json()
        print(f"🔍 [AI Server] JSON Received: {data}")

        # JudgeRequest 객체로 변환 (Validation)
        judge_req = JudgeRequest(**data)

        # AI 판사 호출
        result = judge_service.judge_case(judge_req.roomId, judge_req.day, judge_req.pleas)
        print(f"✅ [AI Server] Judgment Result: {result}")
        return result

    except Exception as e:
        print(f"💥 [AI Server] Critical Error:\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=str(e))
