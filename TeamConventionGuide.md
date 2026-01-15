 **프로젝트**를 위한 통합 컨벤션 가이드라인입니다.
Backend(Spring), Frontend(React), AI(Python), common(Infra,문서) 팀원 모두가 동일한 규칙 아래 협업할 수 있도록 정리했습니다.

---

# 📜 Project A: Team Convention Guide

## 1. 개발 컨벤션 (Coding Standards)

언어별 특성은 존중하되, 전체적인 구조와 명명 규칙을 통일합니다.

### 1.1. 명명 규칙 (Naming Case)
| 구분 | Frontend (TS/React) | Backend (Java) | AI (Python) | 예시 |
| :--- | :--- | :--- | :--- | :--- |
| **변수/함수** | `camelCase` | `camelCase` | `snake_case` | `userCount`, `calc_score` |
| **클래스/컴포넌트** | `PascalCase` | `PascalCase` | `PascalCase` | `UserList`, `LoginController` |
| **상수 (Constant)** | `UPPER_SNAKE` | `UPPER_SNAKE` | `UPPER_SNAKE` | `MAX_COUNT` |
| **폴더(패키지)** | `kebab-case` | `snake_case` (package) | `snake_case` | `user-auth`, `com.project.auth` |
| **파일** | `PascalCase` (.jsx) | `PascalCase` (.java) | `snake_case` (.py) | `Login.tsx`, `auth_utils.py` |

### 1.2. 주석 (Comments)
- **언어:** **한글** 작성을 원칙으로 합니다.
- **내용:** "무엇을(What)" 하는지보다 **"왜(Why)"** 이렇게 짰는지를 설명합니다.
- **TODO:** 추후 작업이 필요한 경우 `// TODO: [작성자] 내용` 형태로 남깁니다.

### 1.3. 포맷팅 (Formatter)
IDE 설정을 통일하여 불필요한 코드 변경(공백 차이 등)을 방지합니다.
- **Frontend:** Prettier (기본 설정)
- **Backend:** IntelliJ Default / Google Java Style Guide
- **AI:** Black Formatter / PEP8

---

## 2. Git 컨벤션 (Version Control)

### 2.1. 브랜치 전략 (Branch Strategy)
**Git-Flow**를 변형하여 사용합니다.

| 브랜치명 | 설명 | 배포 환경 | 관리 |
| :--- | :--- | :--- | :--- |
| `master` | 최종 배포 가능한 안정 버전 | Production (운영) | **Protected** (Lead만 Merge) |
| `release` | 운영 배포 전 최종 테스트 버전 | Staging (테스트) | **Protected** |
| `develop` | 개발 중인 기능이 통합되는 곳 | Local/Dev | **Protected** (PR로만 Merge) |
| `hotfix` | 급하게 처리해야될 문제 | Local | 개발자 개별 생성 |
| `[Part]/S14P11A601-이슈번호-기능명` | 새로운 기능 개발 | Local | 개발자 개별 생성 |
| `[Part]/S14P11A601-이슈번호-기능명` | 버그 수정 | Local | 개발자 개별 생성 |
| `[Part]/S14P11A601-이슈번호-기능명` | 코드 리팩토링 | Local | 개발자 개별 생성 |
| `[Part]/S14P11A601-이슈번호-기능명` | 설정 변경 및 기타 작업 | Local | 개발자 개별 생성 |

형식: [Part]/S14P11A601-이슈번호-기능명

|Part  식별자   | 설명	                | 예시 브랜치명 |
| :--- | :--- | :--- |
|fe            | Frontend 작업	       | fe/S14P11A601-5-로그인-ui |
|be            | Backend 작업	       | be/S14P11A601-12-인증-api |
|ai            | AI/Data 작업	       | ai/S14P11A601-24-객체-탐지 |
|common        | 공통 설정/문서/Infra   | common/S14P11A601-1-도커설정 |


**👉 작업 흐름:**
1. `develop`에서 `[Part]/S14P11A601-이슈번호-기능명` 브랜치 생성 (예: `be/S14P11A601-5-개발`)
2. 기능 개발 완료 후 `develop`으로 **Pull Request (PR)** 생성
3. 코드 리뷰 후 Merge
4. 스프린트 종료 시 `develop` -> `release` Merge 및 테스트
5. 테스트 통과 시 `release` -> `master` Merge

### 2.2. 커밋 메시지 규칙 (Commit Message)
**형식:** `[태그/파트] - 메시지` (한글 작성 권장)

| 태그 | 설명 | 예시 |
| :--- | :--- | :--- |
| `[feat]` | 새로운 기능 추가 | `[feat/be] - 로그인 API 구현` |
| `[fix]` | 버그 수정 | `[fix/be] - 회원가입 시 중복 체크 오류 수정` |
| `[docs]` | 문서 수정 (README 등) | `[docs/common] - API 명세서 업데이트` |
| `[style]` | 코드 포맷팅 (로직 변경 X) | `[style/fe] - Prettier 적용` |
| `[refactor]` | 코드 리팩토링 | `[refactor/be] - 사용자 조회 쿼리 최적화` |
| `[test]` | 테스트 코드 추가/수정 | `[test/be] - 로그인 성공 테스트 케이스 추가` |
| `[chore]` | 빌드, 패키지 매니저 설정 등 | `[chore/common] - 초기 개발 환경 구성` |
| `[rename]` | 폴더 생성, 파일 이름 변경, 파일 이동 등 | `[rename/common] - 폴더 구조 생성` |

---

## 3. Jira 컨벤션 (Project Management)

### 3.1. 이슈 계층 구조 (Hierarchy)

| 계층 | 유형 | 설명 | 작성 예시 |
| :--- | :--- | :--- | :--- |
| **Lv 1** | **Epic** | 큰 목표 (스프린트 단위 이상) | `[BE] 회원 관리 시스템`, `[FE] 인게임 UI` |
| **Lv 2** | **Story** | 사용자 관점의 기능 (User Value) | `사용자는 비밀번호를 재설정할 수 있다` |
| **Lv 2** | **Task** | 개발자 관점의 작업 (Tech/Admin) | `DB 스키마 설계`, `CI/CD 파이프라인 구축` |
| **Lv 2** | **Bug** | 결함 및 오류 | `로그인 버튼 클릭 시 무반응 현상` |
| **Lv 3** | **Sub-task** | 실제 수행할 세부 작업 | `JWT 토큰 발급 로직 구현`, `화면 퍼블리싱` |

### 3.2. 중요도 (Priority) - 우선순위 기준

| 등급 | 의미 | 판단 기준 (개발자 행동 가이드) |
| :--- | :--- | :--- |
| **Highest** (상) | **Blocker** | "이거 안 되면 다음 단계 진행 불가."  **즉시 해결. 치명적인 버그(기능 안됨)** |
| **High** (중상) | **Critical** | "이번 배포에 무조건 포함되어야 함." 핵심 기능. **이상한 결과를 내는 버그(기능은 됨)**|
| **Medium** (중) | **Major** | "일반적인 기능." 일정에 맞춰 순차적 개발.  |
| **Low** (중하) | **Minor** | "불편하지만 서비스는 됨." 사소한 UI/UX 수정. 당장 큰 문제가 안됨 |
| **Lowest** (하) | **Trivial** | "나중에 시간 남으면 함." 오타 수정 등. |

### 3.3. 워크플로우 (Status Flow)
이슈 카드는 상태에 따라 보드를 이동합니다.

1.  **To Do (할 일):** 스프린트에 등록되었으나 아직 시작 안 함.
2.  **In Progress (진행 중):** 실제 개발 착수. (브랜치 생성 시점)
3.  **Code Review (리뷰):** 개발 완료, PR 생성함.
4.  **Done (완료):** Merge 완료 및 테스트 종료.

---

## 🚀 협업 시나리오 (Workflow Summary)

팀원이 **"로그인 기능"**을 개발할 때의 흐름입니다.

1.  **[Jira]** 본인에게 할당된 **Story**("사용자는 로그인을 할 수 있다")를 확인하고 상태를 `In Progress`로 변경.
2.  **[Git]** 로컬에서 `be/S14P11A601-이슈번호-기능명` 브랜치 생성.
3.  **[Dev]** 코드 작성.
4.  **[Git]** 커밋 작성: `[feat/be] - JWT 발급 로직 구현`
5.  **[Git]** 작업 완료 후 `develop` 브랜치로 **Pull Request (PR)** 생성.
    *   *PR 제목:* `[common] - PR용 템플릿 컨벤션 생성`
6.  **[Jira]** 이슈 상태를 `Code Review`로 변경 및 PR 링크 첨부.
7.  **[Team]** 코드 리뷰 승인 후 `develop`에 Merge.
8.  **[Jira]** 이슈 상태를 `Done`으로 변경.