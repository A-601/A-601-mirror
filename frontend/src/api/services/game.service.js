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

        // ✅ intro(roll) 연출 중 flag ON (Roll 유지용)
        store.setIntroRoleShowing?.(true);

        // ✅ roll 끝나면 pendingStage 있으면 이동 (요구사항: 4초)
        this.clearIntroTimer();
        this.introTimer = setTimeout(() => {
          const s = useAppStore.getState();
          s.setIntroRoleShowing?.(false);

          const next = s.pendingStage;
          if (next && s.currentStage === "role") {
            s.setStage(next);
            s.setPendingStage?.(null);
          }
        }, 4000);

        return;
      }

      case "ALIEN_PICK": {
        // 서버 payload: data = { userId, targetUserId, confirmed }
        const confirmed = Boolean(data && data.confirmed);
        const pickerUserId = String(
          data && data.userId ? data.userId : "",
        ).trim();
        const targetUserId = String(
          data && data.targetUserId ? data.targetUserId : "",
        ).trim();

        if (!targetUserId) return;

        // (기존 유지) store에 "최종 확정 target" 같은 게 필요하면 confirmed일 때만 저장
        if (confirmed) {
          store.setAlienPickTargetUserId?.(targetUserId);
          setTimeout(() => {
            // 기존 동작 유지하되, 이게 UI를 지우는 효과면 원치 않을 수 있음
            // 필요하면 제거/완화 가능
            useAppStore.getState().setAlienPickTargetUserId?.(null);
          }, 2000);
        }

        // ✅ 핵심: confirmed 여부 상관없이 NightStage로 브로드캐스트
        window.dispatchEvent(
          new CustomEvent("ALIEN_PICK", {
            detail: {
              userId: pickerUserId || null, // 누른 외계인(2명 구분)
              targetUserId, // 누른 대상
              confirmed, // false=테두리 shadow, true=shadow+fill
            },
          }),
        );

        return;
      }

      case "VIDEO_VIEW": {
        const alien = Boolean(message?.alien ?? false);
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

        // ✅ JUDGMENT가 아니면 이전 판결 데이터 제거
        if (phase !== "JUDGMENT") {
          store.setJudgeResult?.(null);
        }

        // ✅✅ Roll 연출 중이면: stage를 절대 바꾸지 말고 "pendingStage"만 쌓기
        // - (문제: GAME_PHASE(DAY)가 GAME_START 직후 와서 roll이 바로 morning으로 넘어갔음)
        if (store.isIntroRoleShowing) {
          const introPendingMap = {
            DAY: "morning",
            DEFENSE: "ai",
            NIGHT: "night",
            JUDGMENT: "waiting",
            ALIENKILL: "result",
          };
          const next = introPendingMap[phase];
          if (next) store.setPendingStage?.(next);
          return;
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

        // ✅ JUDGMENT → waiting
        if (phase === "JUDGMENT") {
          store.setJudgeResult?.(null);
          store.setPendingStage?.(null);
          if (store.currentStage !== "waiting") store.setStage("waiting");
          return;
        }

        // ✅ NIGHT → night (write/speak 초기화)
        if (phase === "NIGHT") {
          this.clearNightResultTimer();
          try {
            sessionStorage.removeItem("writeText");
            sessionStorage.removeItem("speakText");
          } catch {}
          store.setPendingStage?.(null);
          if (store.currentStage !== "night") store.setStage("night");
          return;
        }

        // ✅ DAY는 result/pirate 상태여도 즉시 morning으로 전환 (단, roll 중은 위에서 return됨)
        if (phase === "DAY") {
          this.clearNightResultTimer();

          store.setPendingStage?.(null);
          if (store.currentStage !== "morning") store.setStage("morning");

          // stage 이동 후 정리
          store.clearNightResult?.();
          store.clearPirateResult?.();
          return;
        }

        // ✅ GAME_PHASE(ALIENKILL): stage=result만 (타이머/대기 로직 X)
        if (phase === "ALIENKILL") {
          this.clearNightResultTimer();
          store.setPendingStage?.(null);
          if (store.currentStage !== "result") store.setStage("result");
          return;
        }

        // ✅ DEFENSE 처리
        const phaseToStage = {
          DEFENSE: "ai",
        };
        const nextStage = phaseToStage[phase];
        if (!nextStage) return;

        // 특수 화면이면 pending로만 저장
        if (
          store.currentStage === "pirate" ||
          store.currentStage === "result"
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

        // ✅ EXECUTION: 화면 변화 없음
        if (scenario.includes("AI 판결문에 따라 처형되었습니다")) {
          return;
        }

        // ✅ PIRATEKILL (기존 유지)
        if (reason === "PIRATEKILL") {
          this.clearNightResultTimer();
          store.setPirateResult?.({ scenario, reason, userId: deadId || null });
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

        // ✅ PLAYER_DEATH(ALIENKILL): 데이터만 setNightResult (stage 변경 X)
        if (reason === "ALIENKILL") {
          this.clearNightResultTimer();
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
        }, 12000);

        return;

        return;
      }

      default:
        return;
    }
  }
}

export const gameService = new GameService();
