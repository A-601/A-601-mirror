// src/api/services/game.service.js
import { useAppStore } from "../../store";
import { socketService } from "./socket.service";

class GameService {
  introTimer = null;
  endingTimer = null;
  nightResultTimer = null;

  clearIntroTimer() {
    if (this.introTimer) {
      clearTimeout(this.introTimer);
      this.introTimer = null;
    }
  }

  clearEndingTimer() {
    if (this.endingTimer) {
      clearTimeout(this.endingTimer);
      this.endingTimer = null;
    }
  }

  clearNightResultTimer() {
    if (this.nightResultTimer) {
      clearTimeout(this.nightResultTimer);
      this.nightResultTimer = null;
    }
  }

  clearAllTimers() {
    this.clearIntroTimer();
    this.clearEndingTimer();
    this.clearNightResultTimer();
  }

  // =========================
  // Outgoing Actions (publish)
  // =========================

  pirateKill(roomId, targetId) {
    const rid = String(roomId ?? "").trim();
    const tid = String(targetId ?? "").trim();
    if (!rid || !tid) return false;
    if (!socketService.isConnected) return false;

    socketService.publish(`/app/game/action/pirate/${rid}`, {
      targetUserId: tid,
    });
    return true;
  }

  alienPick(roomId, targetId) {
    const rid = String(roomId ?? "").trim();
    const tid = String(targetId ?? "").trim();
    if (!rid || !tid) return false;
    if (!socketService.isConnected) return false;

    socketService.publish(`/app/game/action/alien/${rid}`, {
      targetUserId: tid,
    });
    return true;
  }

  alienKill(roomId, targetId) {
    return this.alienPick(roomId, targetId);
  }

  securityPick(roomId, targetId) {
    const rid = String(roomId ?? "").trim();
    const tid = String(targetId ?? "").trim();
    if (!rid || !tid) return false;
    if (!socketService.isConnected) return false;

    const destination = `/app/game/action/security/${rid}`;
    socketService.publish(destination, { targetUserId: tid });
    return true;
  }

  cctvPick(roomId, targetId) {
    const rid = String(roomId ?? "").trim();
    const tid = String(targetId ?? "").trim();
    if (!rid || !tid) return false;
    if (!socketService.isConnected) return false;

    const destination = `/app/game/action/cctv/${rid}`;
    socketService.publish(destination, { targetUserId: tid });
    return true;
  }

  /**
   * ✅ 변론 제출 (WebSocket PUB + HTTP POST)
   * PUB: /app/game/defense/success/{roomId}/{day}
   * POST: /api/games/defenses/submit/{roomId}/{day}
   *
   * ✅ AiStage에서 호출 (기존 시그니처 유지)
   */
  async submitDefense(roomId, currentTurn, defenseText) {
    const rid = String(roomId ?? "").trim();
    const day = Number(currentTurn);
    const text = String(defenseText ?? "").trim();

    if (!rid || !Number.isFinite(day) || day < 1) {
      console.warn("[gameService] submitDefense: invalid params", {
        roomId: rid,
        day,
      });
      return { success: false, error: "Invalid parameters" };
    }

    if (!socketService.isConnected) {
      console.warn("[gameService] submitDefense: socket not connected");
      return { success: false, error: "Socket not connected" };
    }

    try {
      // ✅ 1) WebSocket PUB (제출 완료 알림, timeout 체크용)
      socketService.publish(`/app/game/defense/success/${rid}/${day}`, {});

      // ✅ 2) HTTP POST (실제 변론 내용 저장)
      const token = sessionStorage.getItem("access_token");
      const headers = { "Content-Type": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/games/defenses/submit/${rid}/${day}`, {
        method: "POST",
        headers,
        body: JSON.stringify({ message: text }),
      });

      if (!response.ok) {
        console.error(
          "[gameService] submitDefense: HTTP error",
          response.status,
        );
        return { success: false, error: `HTTP ${response.status}` };
      }

      const result = await response.json();
      return { success: true, data: result };
    } catch (error) {
      console.error("[gameService] submitDefense: error", error);
      return { success: false, error: error?.message ?? "Unknown error" };
    }
  }

  // =========================
  // Incoming Message Handlers
  // =========================

  handlePersonalMessage(message) {
    const { type, data } = message || {};
    const store = useAppStore.getState();

    switch (type) {
      case "GAME_START": {
        // ✅ role + another 저장
        store.setGameStarted?.(data);

        // intro 끝나면 pendingStage 있으면 이동(기존 연출 유지)
        this.clearIntroTimer();
        this.introTimer = setTimeout(() => {
          const s = useAppStore.getState();
          s.setIntroRoleShowing?.(false);

          const next = s.pendingStage;
          if (next && s.currentStage === "role") {
            s.setStage(next);
            s.setPendingStage?.(null);
          }
        }, 2500);

        return;
      }

      case "ALIEN_PICK": {
        const confirmed = Boolean(data?.confirmed);
        const targetUserId = String(data?.targetUserId ?? "").trim();
        if (confirmed && targetUserId) {
          store.setAlienPickTargetUserId?.(targetUserId);

          // NightStage에서 하이라이트/상태 동기화용 이벤트
          window.dispatchEvent(
            new CustomEvent("ALIEN_PICK", { detail: { targetUserId } }),
          );

          setTimeout(() => {
            useAppStore.getState().setAlienPickTargetUserId?.(null);
          }, 2000);
        }
        return;
      }

      case "VIDEO_VIEW": {
        // ✅ 서버가 {type:'VIDEO_VIEW', alien:true/false} 로 준다고 했음
        const alien = Boolean(message?.alien ?? false);
        // UI/Stage에 전달
        window.dispatchEvent(
          new CustomEvent("VIDEO_VIEW", { detail: { alien } }),
        );
        return;
      }

      case "ACTION_FAILED": {
        const msg = String(message?.message ?? "").trim();
        if (msg) {
          window.dispatchEvent(
            new CustomEvent("ACTION_FAILED", { detail: { message: msg } }),
          );
        }
        return;
      }

      default:
        return;
    }
  }

  handleRoomMessage(message) {
    const { type, data } = message || {};
    const store = useAppStore.getState();

    switch (type) {
      case "GAME_PHASE": {
        if (store.currentStage === "ending") return;

        const phase = String(data?.phase ?? "").trim();
        const durationMs = Number(data?.duration ?? 0);
        const timerEnd = Number(data?.timerEnd ?? 0);

        // timerEnd 반영
        if (Number.isFinite(timerEnd) && timerEnd > 0) {
          store.setTimerEndMs?.(timerEnd);
        } else if (Number.isFinite(durationMs) && durationMs > 0) {
          store.setTimerEndMs?.(Date.now() + durationMs);
        } else {
          store.setTimerEndMs?.(null);
        }

        // seconds 반영
        if (Number.isFinite(durationMs) && durationMs > 0) {
          store.setPhaseSeconds?.(Math.max(1, Math.ceil(durationMs / 1000)));
        }

        // turn 반영 (DAY에서만)
        const turn = Number(data?.currentTurn ?? data?.turn ?? 0);
        if (phase === "DAY" && Number.isFinite(turn) && turn >= 1) {
          store.setCurrentTurn?.(turn);
        }

        // ✅✅ 핵심: JUDGMENT가 아니면 이전 판결 데이터를 무조건 제거
        if (phase !== "JUDGMENT") {
          store.setJudgeResult?.(null);
        }

        // 게임 시작 전이면 pending에만 저장
        if (!store.isGameStarted) {
          const preStageMap = {
            DAY: "morning",
            DEFENSE: "ai",
            NIGHT: "night",
            JUDGMENT: "waiting",
            ALIENKILL: "result",
          };
          const next = preStageMap[phase];
          if (next) store.setPendingStage?.(next);
          return;
        }

        // ✅ JUDGMENT → waiting (AI_RESULT 오면 judgment로 넘어감)
        if (phase === "JUDGMENT") {
          store.setJudgeResult?.(null);
          store.setPendingStage?.(null);
          if (store.currentStage !== "waiting") store.setStage("waiting");
          return;
        }

        // ✅ NIGHT → night (이때 write/speak 초기화)
        if (phase === "NIGHT") {
          this.clearNightResultTimer();

          // ✅ 방어 텍스트(세션) 초기화
          try {
            sessionStorage.removeItem("writeText");
            sessionStorage.removeItem("speakText");
          } catch {}

          store.setPendingStage?.(null);
          if (store.currentStage !== "night") store.setStage("night");
          return;
        }

        // ✅✅ (중요) DAY는 result/pirate 상태여도 즉시 morning으로 전환
        // - 이전에 result 상태면 pending만 쌓여서 전환이 안 되는 문제가 있었음
        // - clearNightResult를 먼저 해버리면 NightResultStage가 fallback 문구로 바뀜
        if (phase === "DAY") {
          this.clearNightResultTimer();

          store.setPendingStage?.(null);
          if (store.currentStage !== "morning") store.setStage("morning");

          // stage 이동 후 정리
          store.clearNightResult?.();
          store.clearPirateResult?.();
          return;
        }

        // ✅✅ 적용 규칙:
        // GAME_PHASE(ALIENKILL) : stage="result"만 (타이머/대기 로직 X)
        if (phase === "ALIENKILL") {
          // 혹시 남아있는 result 타이머(기존 4초) 충돌 방지
          this.clearNightResultTimer();

          store.setPendingStage?.(null);
          if (store.currentStage !== "result") store.setStage("result");
          return;
        }

        // ✅ DAY/DEFENSE 처리
        const phaseToStage = {
          DEFENSE: "ai",
        };
        const nextStage = phaseToStage[phase];
        if (!nextStage) return;

        // 특수 화면이면 pending로만 저장
        if (
          store.currentStage === "pirate" ||
          store.currentStage === "result" ||
          store.isIntroRoleShowing
        ) {
          store.setPendingStage?.(nextStage);
          return;
        }

        if (store.currentStage !== nextStage) {
          store.setStage(nextStage);
        }
        store.setPendingStage?.(null);
        return;
      }

      case "AI_RESULT": {
        const payload =
          data && typeof data === "object"
            ? data
            : {
                executionUser: message?.executionUser,
                summary: message?.summary,
                type: "AI_RESULT",
              };

        store.setJudgeResult?.(payload ?? null);
        store.setPendingStage?.(null);

        if (store.currentStage !== "judgment") {
          store.setStage("judgment");
        }
        return;
      }

      case "PLAYER_DEATH": {
        const scenario = String(data?.Scenario ?? "").trim();
        const reason = String(data?.reason ?? "").trim();
        const deadId = String(data?.userId ?? "").trim();

        // 사망자 기록
        if (deadId) store.addDeadUserId?.(deadId);

        // ✅ EXECUTION: 화면 변화 없음 (AI_RESULT와 동시, stage 건드리면 안 됨)
        if (scenario.includes("AI 판결문에 따라 처형되었습니다")) {
          return;
        }

        // ✅ PIRATEKILL
        if (reason === "PIRATEKILL") {
          this.clearNightResultTimer();
          store.setPirateResult?.({
            scenario,
            reason,
            userId: deadId || null,
          });
          store.setStage?.("pirate");

          this.nightResultTimer = setTimeout(() => {
            const s = useAppStore.getState();
            s.clearPirateResult?.();
            const next = s.pendingStage;
            if (next) {
              s.setStage(next);
              s.setPendingStage?.(null);
            }
          }, 4000);

          return;
        }

        // ✅✅ 적용 규칙:
        // PLAYER_DEATH(ALIENKILL) : 데이터만 store.setNightResult (stage 변경 X)
        if (reason === "ALIENKILL") {
          this.clearNightResultTimer(); // 혹시 이전 타이머가 남아있다면 충돌 방지
          store.setNightResult?.({
            scenario,
            reason: "ALIENKILL",
            userId: deadId || null,
          });
          return;
        }

        // ✅ 일반 NightResult(ALIENKILL 외) : 기존대로 result 4초 유지
        this.clearNightResultTimer();
        store.setNightResult?.({
          scenario,
          reason: reason || null,
          userId: deadId || null,
        });
        store.setStage?.("result");

        this.nightResultTimer = setTimeout(() => {
          const s = useAppStore.getState();
          s.clearNightResult?.();
          const next = s.pendingStage;
          if (next) {
            s.setStage(next);
            s.setPendingStage?.(null);
          }
        }, 4000);

        return;
      }

      case "GAME_OVER": {
        this.clearAllTimers();

        const winnerTeam = String(data?.winnerTeam ?? "").trim();
        const userList = Array.isArray(data?.userList) ? data.userList : [];

        store.startEnding?.({ winnerTeam, userList });

        this.clearEndingTimer();
        this.endingTimer = setTimeout(() => {
          useAppStore.getState().completeEnding?.();
        }, 7000);

        return;
      }

      default:
        return;
    }
  }
}

export const gameService = new GameService();
