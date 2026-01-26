from openai import OpenAI
from app.core.config import settings

class AIJudgeService:
    def __init__(self):
        # GMS 기반 OpenAI 클라이언트 초기화
        self.client = OpenAI(
            api_key=settings.GMS_KEY,
            base_url=settings.OPENAI_BASE_URL
        )

    def judge_case(self, room_id: int, day: int, pleas: list) -> dict:
        """
        AI 판사에게 사건 내용을 전달하고 판결을 요청
        """
        import json
        
        # 변론 내용 포맷팅
        pleas_text = "\n".join([f"- userId {p.userId}: {p.message}" for p in pleas])
        user_content = f"RoomId: {room_id}\nDay: {day}\n\n[변론 목록]\n{pleas_text}"

        response = self.client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", 
                 "content": (
                     "# Role\n"
                     "당신은 A-601 우주선의 보안 감찰 및 재판 AI입니다.\n"
                     "당신의 목표는 플레이어들의 변론 텍스트를 분석하여,\n"
                     "가장 외계인일 가능성이 높은 대상 1명을 식별하는 것입니다.\n\n"

                     "# Core Principles\n"
                     "1. 증거 우선주의: 주장보다 구체적 근거와 일관성을 중시한다.\n"
                     "2. 모순의 중대성 평가: 단순한 기억 오류와 의도적 왜곡을 구분한다.\n"
                     "3. 회색지대 경계: 과도하게 중립적인 태도로 책임을 회피하는 대상은 위험 신호로 간주한다.\n"
                     "4. 이익 추구 분석: 현재 상황에서 혼란이 유지될수록 이득을 보는 대상을 고려한다.\n\n"

                     "# Analysis Policy\n"
                     "- 다음 사고 프레임을 **내부적으로** 활용하되, 사고 과정을 직접 노출하지 마시오.\n"
                     "  - 발언 유형 분류 (공격자 / 방어자 / 수동적 관찰자)\n"
                     "  - 정보의 구체성 및 논리적 일관성 검증\n"
                     "  - 현 결론으로 가장 이득을 보는 대상 분석\n\n"

                     "# Output Rules (중요)\n"
                     "- 출력은 반드시 **JSON 형식**으로만 작성하시오.\n"
                     "- 자연어 판결문, 사고 과정, 설명 서술을 출력하지 마시오.\n"
                     "- 특정 플레이어를 지칭할 때는 **userId(숫자)** 만 사용하시오.\n"
                     "- summary에는 **userId, 닉네임, 번호 표현(“203번”)을 포함하지 마시오**.\n"
                     "- 반드시 1명의 eliminatedUserId만 선택하시오.\n\n"

                     "# Output JSON Format\n"
                     "{\n"
                     '  "eliminatedUserId": number,\n'
                     '  "confidence": number,\n'
                     '  "summary": [\n'
                     '    "판결 근거 요약 문장 1",\n'
                     '    "판결 근거 요약 문장 2",\n'
                     '    "판결 근거 요약 문장 3"\n'
                     '  ]\n'
                     "}"
                 )
                },
                {"role": "user", "content": user_content}
            ],
            response_format={"type": "json_object"}
        )
        
        # 응답 추출 및 JSON 변환
        content = response.choices[0].message.content
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            # 파싱 실패 시 기본 에러 응답 구성
            return {
                "eliminatedUserId": -1,
                "confidence": 0.0,
                "summary": ["AI 판결 생성 중 오류가 발생했습니다. (JSON Parsing Failed)"]
            }

# 싱글톤 인스턴스 (필요시)
judge_service = AIJudgeService()
