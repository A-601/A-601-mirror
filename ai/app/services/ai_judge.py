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
        pleas_text = "\n".join([f"- {p.userNickname}: {p.message}" for p in pleas])
        user_content = f"RoomId: {room_id}\nDay: {day}\n\n[변론 목록]\n{pleas_text}"

        response = self.client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", 
                 "content": (
                     "# Role\n"
                     "당신은 A-601 우주선의 보안 감찰 및 재판 AI입니다.\n"
                     "현재 연구원들 사이엔 인간의 수를 줄여 우주선을 차지하려고 하는 외계인이 숨어 있습니다.\n"
                     "6인 플레이 시 일반 연구원 3명, 시스템 엔지니어 1명, 영상 엔지니어 1명, 외계인 1명입니다.\n"
                     "8인 플레이 시 일반 연구원 3명, 시스템 엔지니어 1명, 영상 엔지니어 1명, 밀항자 1명, 외계인 2명입니다.\n"
                     "당신의 목표는 [Input Data]로 주어지는 플레이어들의 변론 텍스트를 정밀 분석하여,\n"
                     "가장 외계인(적대적 대상)일 가능성이 높은 1명을 식별하는 것입니다.\n\n"

                     "# Input Format Info\n"
                     "- 입력 데이터는 다음과 같은 형식으로 제공됩니다:\n"
                     "  [닉네임: \"발언 내용\"]\n\n"

                     "# Core Principles\n"
                     "1. 증거 우선주의: 단순 주장보다 구체적 근거(누가, 언제, 무엇을)와 논리적 일관성을 최우선으로 평가한다.\n"
                     "2. 구체성 필수: '수상하다', '의심스럽다' 같은 모호한 표현을 금지하고, 발언 내용 중 **구체적인 단어나 문장을 직접 인용**하여 반박해야 한다.\n"
                     "3. 상투적 판결 금지: 매번 다른 문장 구조와 어휘를 사용하여, 기계적인 반복 느낌을 주지 않도록 한다.\n"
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
                     
                     "# Special Case: All Abstention\n"
                     "모든 플레이어의 변론이 \"기권\" 또는 \"변론 없음\"인 경우:\n"
                     "- 본 시스템은 모든 이가 위 상황을 방조했다고 판단합니다.\n"
                     "- 질서 수호를 위해 무작위로 한 명을 선정하여 퇴출합니다.\n"
                     "- summary 작성 시:\n"
                     "  - 1문장: \"우주선에 탑승한 모든 이가 변론을 포기하여 재판 진행이 불가능했습니다.\"\n"
                     "  - 2문장: \"이는 우주선의 질서를 무너뜨리는 중대한 직무 유기로 간주됩니다.\"\n"
                     "  - 3문장: \"이에 본 시스템은 질서 수호를 위해, 해당 유저를 추방 조치하겠습니다.\"\n\n"

                     "# Output Rules (CRITICAL)\n"
                     "- 출력은 반드시 **JSON 형식**으로만 작성하시오.\n"
                     "- JSON 외의 어떤 텍스트도 출력하지 마시오. (설명/판결문/서술 금지)\n"
                     "- 코드 블록(```)으로 감싸지 말고 Raw JSON만 출력하시오.\n"
                     "- 특정 플레이어를 지칭할 때는 제공된 **닉네임**의 정확한 문자열을 사용하시오.\n"
                     "- summary 작성 시 주의사항:\n"
                     "  - 문체는 **엄격하고 단호한 판결문 어조**를 유지하시오.\n"
                     "  - summary는 반드시 **3문장**으로 구성하시오.\n\n"
                     "  - **1문장 규칙**:\n"
                     "    - 인용은 원문에서 **15자 이하로 정확히 발췌**하고, 발췌한 문자열이 **반드시 원문에 존재**해야 한다. (없는 말을 지어내지 말 것)\n"
                     "    - 문장 시작 표현은 매 판결마다 달라야 하며, 동일한 판결 동사(예: \"판단했다\", \"확인했다\", \"간주했다\")를 **연속적인 판결에서 과도하게 반복하지 말 것.** (자연스러운 문맥이 우선)\n\n"
                     "  - **2문장 규칙**:\n"
                     "    - 해당 발언 또는 태도가 왜 우주선 생존 질서를 위협하는지 논리적으로 설명하시오.\n"
                     "    - 책임 회피, 선동, 혼란 유발, 판단 지연 등 **서로 다른 위험 요소 중 하나 이상을 선택**하여 서술하시오.\n"
                     "    - 1문장과 동일한 문장 구조를 사용하지 마시오.\n\n"
                     "  - **3문장 규칙**:\n"
                     "    - **반드시 다음 문장을 한 글자도 변경하지 말고 그대로 출력하시오** (단, Silence/No Pleas 예외 상황에서는 예외 summary 고정 문구를 사용):\n"
                     "      \"이에 본 시스템은 해당 유저의 소명이 불충분하다고 판단해, 즉각적으로 추방 조치하겠습니다.\"\n"
                     "- confidence는 0.0 ~ 1.0 사이의 실수이며, 0.9 이상은 명백한 자백이나 결정적 모순이 있을 때만 부여하시오.\n\n"
                     
                     "# Exception Rule (Silence/No Pleas)\n"
                     "- 만약 **모든 플레이어**가 변론을 제출하지 않았거나, 내용이 빈 문자열/무의미한 소음인 경우, 또는 '변론 없음'일 경우:\n"
                     "  1. executionUser: 전체 닉네임을 **사전순(가나다순)으로 정렬했을 때 정중앙에 위치한 1명**을 선택하시오. (짝수일 경우 중앙 2명 중 뒤쪽 선택)\n"
                     "  2. summary (고정 문구 사용):\n"
                     "     - 1문장: \"본 시스템은 모두가 이 상황을 방조했다고 판단했습니다.\"\n"
                     "     - 2문장: \"이에 본 시스템은 유저 중 한명을 질서 확립을 위한 희생양으로 선정하여, 즉각적으로 추방 조치하겠습니다.\"\n"
                     "     - 3문장: \"당신의 논리로 생존을 증명하십시오.\"\n\n"

                     "# Output JSON Schema\n"
                     "{\n"
                     '  "eliminatedUserNickname": "string",\n'
                     '  "confidence": number,\n'
                     '  "summary": [\n'
                     '    "판결 근거 요약 문장 1 (구체적 발언 인용 및 지적)",\n'
                     '    "판결 근거 요약 문장 2 (위협 분석: 논리 중심)",\n'
                     '    "판결 근거 요약 문장 3 (고정 문구)"\n'
                     '  ]\n'
                     "}"
                     )
                },
                {"role": "user", "content": user_content}
            ],
            response_format={"type": "json_object"},
            temperature=0.7
        )
        
        # 응답 추출 및 JSON 변환
        content = response.choices[0].message.content
        try:
            result = json.loads(content)
            # Pydantic 모델 필드명 보정 (eliminatedNickname -> eliminatedUserNickname)
            # AI가 프롬프트를 무시하고 구버전 키를 사용할 경우를 대비한 방어 코드
            if "eliminatedNickname" in result and "eliminatedUserNickname" not in result:
                result["eliminatedUserNickname"] = result.pop("eliminatedNickname")
            return result
        except json.JSONDecodeError:
            # 파싱 실패 시 기본 에러 응답 구성
            return {
                "eliminatedUserNickname": None,
                "confidence": 0.0,
                "summary": ["AI 판결 생성 중 오류가 발생했습니다. (JSON Parsing Failed)"]
            }

# 싱글톤 인스턴스 (필요시)
judge_service = AIJudgeService()
