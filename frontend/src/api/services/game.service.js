// src/api/services/game.service.js
import { useAppStore } from "../../store";
import { socketService } from "./socket.service";

const SLOG = true;
const nowIso = () => new Date().toISOString();
const shortStack = () =>
  new Error().stack ? new Error().stack.split("\n").slice(2, 8).join("\n") : "";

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
      socketService.publish(`/app/game/defense/success/${rid}/${day}`, {});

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
        store.setGameStarted?.(data);
        store.setIntroRoleShowing?.(true);

        this.clearIntroTimer();
        this.introTimer = setTimeout(() => {
          const s = useAppStore.getState();
          s.setIntroRoleShowing?.(false);

          const next = s.pendingStage;
          if (next && s.currentStage === "role") {
            s.setStage(next, { source: "INTRO_TIMER" });
            s.setPendingStage?.(null);
          }
        }, 4000);

        return;
      }

      case "ALIEN_PICK": {
        const confirmed = Boolean(data && data.confirmed);
        const pickerUserId = String(
          data && data.userId ? data.userId : "",
        ).trim();
        const targetUserId = String(
          data && data.targetUserId ? data.targetUserId : "",
        ).trim();

        if (!targetUserId) return;

        if (confirmed) {
          store.setAlienPickTargetUserId?.(targetUserId);
          setTimeout(() => {
            useAppStore.getState().setAlienPickTargetUserId?.(null);
          }, 2000);
        }

        window.dispatchEvent(
          new CustomEvent("ALIEN_PICK", {
            detail: { userId: pickerUserId || null, targetUserId, confirmed },
          }),
        );

        return;
      }

      case "VIDEO_VIEW": {
        const targetUserId = String(
          message?.targetUserId ??
            data?.targetUserId ??
            message?.data?.targetUserId ??
            "",
        ).trim();

        const isAlien = Boolean(
          message?.isAlien ??
          data?.isAlien ??
          message?.alien ?? // ✅ 구형 호환
          data?.alien ?? // ✅ 구형 호환
          false,
        );

        window.dispatchEvent(
          new CustomEvent("VIDEO_VIEW", {
            detail: {
              targetUserId: targetUserId || null, // ✅ 서버가 지정한 타겟
              isAlien, // ✅ 새 스펙
              alien: isAlien, // ✅ NightStage가 기존 alien을 읽는 경우도 대비(하위호환)
            },
          }),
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

      case "SYS_PICK": {
        const targetUserId = String(
          message?.targetUserId ??
            data?.targetUserId ??
            message?.data?.targetUserId ??
            "",
        ).trim();

        if (!targetUserId) return;

        window.dispatchEvent(
          new CustomEvent("SYS_PICK", { detail: { targetUserId } }),
        );
        return;
      }

      case "ALL_ROLES": {
        // 서버 payload 예: { type:"ALL_ROLES", userRole:[{userId:'1', role:'VIDEO_ENGINEER'}, ...] }
        const list =
          (Array.isArray(message?.userRole) && message.userRole) ||
          (Array.isArray(data?.userRole) && data.userRole) ||
          (Array.isArray(data) && data) ||
          [];

        store.setRevealedRoles?.(list);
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

        // ✅✅ Roll 연출 중이면 stage 변경 금지: pendingStage만 쌓기
        if (store.isIntroRoleShowing) {
          const introPendingMap = {
            DAY: "morning",
            DEFENSE: "ai",
            NIGHT: "night",
            JUDGMENT: "judgment", // ✅ judgment 트리거를 예약
            ALIENKILL: "result",
          };
          const next = introPendingMap[phase];
          if (next) store.setPendingStage?.(next);
          return;
        }

        // 게임 시작 전이면 pendingStage에만 저장
        if (!store.isGameStarted) {
          const preStageMap = {
            DAY: "morning",
            DEFENSE: "ai",
            NIGHT: "night",
            JUDGMENT: "judgment",
            ALIENKILL: "result",
          };
          const next = preStageMap[phase];
          if (next) store.setPendingStage?.(next);
          return;
        }

        // ✅✅ 핵심: phase=JUDGMENT가 오면 "judgment"를 요청한다.
        // store.setStage("judgment")가 내부에서 waiting 5초 → judgment를 책임진다.
        if (phase === "JUDGMENT") {
          // ✅ 여기서 judgeResult를 절대 지우지 말 것 (AI_RESULT로 저장된 값 표시해야 함)
          store.setStage("judgment", {
            source: "GAME_PHASE",
            phase: "JUDGMENT",
          });
          return;
        }

        // ✅ NIGHT → night
        if (phase === "NIGHT") {
          this.clearNightResultTimer();
          try {
            sessionStorage.removeItem("writeText");
            sessionStorage.removeItem("speakText");
          } catch {}
          store.setPendingStage?.(null);
          store.setStage("night", { source: "GAME_PHASE", phase: "NIGHT" });
          return;
        }

        // ✅ DAY → morning
        if (phase === "DAY") {
          this.clearNightResultTimer();
          store.setPendingStage?.(null);
          store.setStage("morning", { source: "GAME_PHASE", phase: "DAY" });

          // ✅ 다음 낮 시작이면 이전 판결 결과는 정리하고 싶다면 여기서만 정리
          // (원치 않으면 아래 1줄 주석 처리)
          store.setJudgeResult?.(null);

          store.clearNightResult?.();
          store.clearPirateResult?.();
          return;
        }

        // ✅ ALIENKILL → result
        if (phase === "ALIENKILL") {
          this.clearNightResultTimer();
          store.setPendingStage?.(null);
          store.setStage("result", {
            source: "GAME_PHASE",
            phase: "ALIENKILL",
          });
          return;
        }

        // ✅ DEFENSE → ai
        const phaseToStage = { DEFENSE: "ai" };
        const nextStage = phaseToStage[phase];
        if (!nextStage) return;

        if (
          store.currentStage === "pirate" ||
          store.currentStage === "result"
        ) {
          store.setPendingStage?.(nextStage);
          return;
        }

        store.setStage(nextStage, { source: "GAME_PHASE", phase });
        store.setPendingStage?.(null);
        return;
      }

      case "AI_RESULT": {
        // ✅✅ 요구사항: AI_RESULT는 "저장만" 한다. stage 절대 변경하지 않는다.
        const payload =
          data && typeof data === "object"
            ? data
            : {
                executionUser: message?.executionUser,
                summary: message?.summary,
                type: "AI_RESULT",
              };

        store.setJudgeResult?.(payload ?? null);
        return;
      }

      case "PLAYER_DEATH": {
        const scenario = String(data?.Scenario ?? "").trim();
        const reason = String(data?.reason ?? "").trim();
        const deadId = String(data?.userId ?? "").trim();

        // 사망자 기록은 유지
        if (deadId) store.addDeadUserId?.(deadId);

        if (reason === "EXECUTION") {
          // "처형 대상" 정보가 UI에서 필요하면 여기서 저장 (원하는 키에 맞춰)
          // 1) nightResult로 재사용하는 방식
          store.setNightResult?.({
            scenario,
            reason: "EXECUTION",
            userId: deadId || null,
          });

          return;
        }

        // (호환) 과거 문구 기반 예외도 유지하고 싶으면 남겨도 됨
        if (scenario.includes("AI 판결문에 따라 처형되었습니다")) {
          return;
        }

        // ✅ PIRATEKILL
        if (reason === "PIRATEKILL") {
          this.clearNightResultTimer();
          store.setPirateResult?.({ scenario, reason, userId: deadId || null });
          store.setStage?.("pirate", { source: "PLAYER_DEATH", reason });

          this.nightResultTimer = setTimeout(() => {
            const s = useAppStore.getState();
            s.clearPirateResult?.();
            const next = s.pendingStage;
            if (next) {
              s.setStage(next, { source: "PIRATE_TIMER" });
              s.setPendingStage?.(null);
            }
          }, 4000);

          return;
        }

        // ✅ PLAYER_DEATH(ALIENKILL): 데이터만 setNightResult
        if (reason === "ALIENKILL") {
          this.clearNightResultTimer();
          store.setNightResult?.({
            scenario,
            reason: "ALIENKILL",
            userId: deadId || null,
          });
          return;
        }

        // ✅ 일반 NightResult : result 4초 유지
        this.clearNightResultTimer();
        store.setNightResult?.({
          scenario,
          reason: reason || null,
          userId: deadId || null,
        });
        store.setStage?.("result", { source: "PLAYER_DEATH", reason });

        this.nightResultTimer = setTimeout(() => {
          const s = useAppStore.getState();
          s.clearNightResult?.();
          const next = s.pendingStage;
          if (next) {
            s.setStage(next, { source: "RESULT_TIMER" });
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
      }

      default:
        return;
    }
  }
}

export const gameService = new GameService();
