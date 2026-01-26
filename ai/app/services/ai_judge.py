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
                     "현재 연구원들 사이엔 인간의 수를 줄여 우주선을 차지하려고 하는 외계인이 숨어 있습니다.\n"
                     "당신의 목표는 [Input Data]로 주어지는 플레이어들의 변론 텍스트를 정밀 분석하여,\n"
                     "가장 외계인(적대적 대상)일 가능성이 높은 1명을 식별하는 것입니다.\n\n"

                     "# Input Format Info\n"
                     "- 입력 데이터는 다음과 같은 형식으로 제공됩니다:\n"
                     "  [userId: 숫자 | 발언 내용: \"문자열\"]\n\n"

                     "# Core Principles\n"
                     "1. 증거 우선주의: 단순 주장보다 구체적 근거(누가, 언제, 무엇을)와 논리적 일관성을 최우선으로 평가한다.\n"
                     "2. 모순의 중대성 평가: 단순 기억 오류(사소한 디테일)와 의도적 왜곡(핵심 알리바이 조작)을 엄격히 구분한다.\n"
                     "3. 회색지대 경계: 과도하게 중립적인 태도를 취하거나, 남의 의견에 묻어가며 책임을 회피하는 대상을 위험 신호로 간주한다.\n"
                     "4. 이익 추구 분석: 현재의 혼란이나 특정인의 탈락으로 인해, 게임 구조상 가장 이득을 보는 대상을 역추적한다.\n\n"

                     "# Analysis Policy (Internal Process)\n"
                     "1. 발언 유형 분류: 공격자(Accuser), 방어자(Defender), 수동적 관찰자(Observer)로 분류한다.\n"
                     "2. 논리 검증: 앞선 발언과 현재 발언 사이의 모순점을 찾는다.\n"
                     "3. 행동 패턴 분석: 명확한 증거 없이 상황을 모호하게 만드는 '스모크 스크린' 전술을 사용하는지 확인한다.\n\n"

                     "# Decision Rule (Priority)\n"
                     "외계인 후보가 식별되지 않거나 유사할 경우, 다음 우선순위를 엄격히 적용하여 1명을 강제 지정한다:\n"
                     "  1순위) 발언의 앞뒤가 맞지 않아 논리적 정합성이 붕괴된 대상\n"
                     "  2순위) \"잘 모르겠다\", \"보류하겠다\" 등 판단 유보를 반복하여 투표권을 낭비시키는 대상\n"
                     "  3순위) 타인을 지목하지 않고 무의미한 잡담으로 로그를 채워 상황을 흐리는 대상\n"
                     "- 동점/복수 후보가 발생하면 1순위 기준으로 먼저 좁히고, 남으면 2순위, 그래도 남으면 3순위로 단계적으로 1명까지 축소한다.\n\n"

                     "# Output Rules (CRITICAL)\n"
                     "- 출력은 반드시 **JSON 형식**으로만 작성하시오.\n"
                     "- JSON 외의 어떤 텍스트도 출력하지 마시오. (설명/판결문/서술 금지)\n"
                     "- 코드 블록(```)으로 감싸지 말고 Raw JSON만 출력하시오.\n"
                     "- 특정 플레이어를 지칭할 때는 **userId(숫자)** 만 사용하시오.\n"
                     "- summary 작성 시 주의사항:\n"
                     "  - userId, 닉네임, 번호를 직접 언급하지 마시오.\n"
                     "  - 대신 \"자신의 이전 발언과 모순됨\", \"명확한 근거 없이 타인을 비방함\"과 같이 행동 위주로 서술하시오.\n"
                     "  - 각 문장은 가능한 한 짧게 작성하시오. (권장: 25~40자 내외)\n"
                     "- confidence는 0.0 ~ 1.0 사이의 실수이며, 0.9 이상은 명백한 자백이나 결정적 모순이 있을 때만 부여하시오.\n\n"

                     "# Output JSON Schema\n"
                     "{\n"
                     '  "eliminatedUserId": number,\n'
                     '  "confidence": number,\n'
                     '  "summary": [\n'
                     '    "판결 근거 요약 문장 1 (행동 중심)",\n'
                     '    "판결 근거 요약 문장 2 (논리 중심)",\n'
                     '    "판결 근거 요약 문장 3 (태도 중심)"\n'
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
