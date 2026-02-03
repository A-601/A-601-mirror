// src/store/slices/lobbySlice.js

const STAGES = [
  "lobby",
  "role",
  "morning",
  "night",
  "ai",
  "waiting", // ✅ JUDGMENT 대기
  "judgment", // ✅ AI_RESULT 결과
  "pirate",
  "result",
  "ending",
];

// ✅ waiting 최소 노출 시간(연출 강제) - 요구사항: 5초
const WAITING_MIN_MS = 5000;

export const createLobbySlice = (set, get) => {
  // ✅ judgment 연출 타이머는 zustand state가 아니라 slice 클로저로 관리
  let pendingTimer = null;

  const clearPendingTimer = (_reason = "") => {
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
  };

  // =========================
  // Game state
  // =========================
  isGameStarted: false,
  myRole: null,

  // ✅ ALIEN일 때 다른 ALIEN userId(서버 GAME_START.another)
  anotherAlien: null,

  currentStage: "lobby",
  currentTurn: 1,

  // Timer
  phaseSeconds: 60,
  timerEndMs: null,

  // intro / pending
  isIntroRoleShowing: false,
  pendingStage: null,

  // Pirate (결과/타겟)
  pirateTargetUserId: null,
  pirateTargetName: null,
  hasPirateUsed: false, // 게임당 한 번 처형 사용 여부

  // Night result
  nightResultScenario: null,
  nightResultReason: null,
  nightResultUserId: null,
  nightResultUserName: null,

  // AI pick highlight
  alienPickTargetUserId: null,

  // Death list
  deadUserIds: [],

  // ✅ AI_RESULT 저장 (ResultAi에서 표시)
  judgeResult: null,

  // Game over
  gameOverWinnerTeam: null,
  gameOverUserList: [],

  // =========================
  // Setters
  // =========================

  // ✅ merge로 안전하게 (HOST_CHANGED 같은 부분 업데이트 대응)
  setRoomInfo: (roomInfo) => {
    const prev = get().roomInfo || {};
    const next =
      roomInfo && typeof roomInfo === "object"
        ? { ...prev, ...roomInfo }
        : prev;
    set({ roomInfo: next });
  },

  setUserList: (userList) =>
    set({ userList: Array.isArray(userList) ? userList : [] }),
  setMyInfo: (myInfo) => set({ myInfo: myInfo ?? null }),

  // ✅✅ myUserId는 sessionStorage에도 저장(재접속/새로고침 안정)
  setMyUserId: (myUserId) => {
    const v = String(myUserId ?? "").trim();
    if (v) sessionStorage.setItem("userId", v);
    set({ myUserId: v || null });
  },

  setConnected: (v) => set({ isConnected: Boolean(v) }),
  setConnecting: (v) => set({ isConnecting: Boolean(v) }),
  setError: (err) => set({ error: err ?? null }),

  addMessage: (msg) => set({ messages: [...(get().messages || []), msg] }),
  clearMessages: () => set({ messages: [] }),

  // ✅ 호환: lobby.service.js 에서 addChatMessage를 호출하는 경우가 있어서 alias 제공
  addChatMessage: (msg) => set({ messages: [...(get().messages || []), msg] }),

  setStage: (stage) => {
    const next = STAGES.includes(stage) ? stage : "lobby";
    sessionStorage.setItem("stage", next);
    set({ currentStage: next }, false, actionName);
  };

  const queueNext = (next, _reason, _meta) => {
    set({ queuedNextStage: next }, false, `lobby/queueNextStage:${next}`);
  };

  const commitQueuedIfExists = (_reason = "") => {
    const queued = get().queuedNextStage;
    if (!queued) return;

    commitStage(queued, `lobby/queueCommit:${queued}`, { reason: _reason });
    set({ queuedNextStage: null }, false, "lobby/clearQueuedNextStage");
  };

  /**
   * ✅✅ JUDGMENT 연출 시작:
   * - waiting을 최소 5초 강제 노출
   * - 5초 후 judgment 커밋
   * - pending 중 들어온 stage는 queuedNextStage로 저장해뒀다가 judgment 커밋 직후 즉시 반영
   */
  const startPendingJudgment = (_meta) => {
    const state = get();

    // 최신 judgment 도착 기준 5초 보장: 항상 리셋
    clearPendingTimer("startPendingJudgment");

    const cur = state.currentStage;
    const forceWaiting = cur !== "waiting";

    if (forceWaiting) {
      sessionStorage.setItem("stage", "waiting");
    }

    set(
      {
        currentStage: forceWaiting ? "waiting" : cur,

        // ✅ pendingStage는 game.service.js 예약용 → 절대 건드리지 않음
        judgmentPending: true,

        // ✅ 연출 시작 시 큐 초기화 (이전 라운드 잔재 제거)
        queuedNextStage: null,
      },
      false,
      "lobby/setStage:pendingJudgment",
    );

    pendingTimer = setTimeout(() => {
      const s2 = get();

      if (s2.judgmentPending) {
        // 1) judgment 커밋
        sessionStorage.setItem("stage", "judgment");
        set(
          { currentStage: "judgment", judgmentPending: false },
          false,
          "lobby/pendingCommit:judgment",
        );

        // 2) queued가 있으면 즉시 커밋(놓침 방지)
        commitQueuedIfExists("afterPendingJudgment");
      }

  setHasPirateUsed: (v) => set({ hasPirateUsed: Boolean(v) }),

  // =========================
  // ✅✅ COMPAT: GAME_STATUS handler
  // =========================
  updateRoomStatus: (data) => {
    if (!data || typeof data !== "object") return;

  return {
    // =========================
    // Base Lobby/Game State
    // =========================
    roomInfo: {
      hostId: null,
      title: "",
      currentUsers: 0,
      maxUsers: 8,
      status: "WAITING",
    },

    userList: [],
    myInfo: null,
    myUserId: null,

    // =========================
    // Connection / Chat
    // =========================
    isConnected: false,
    isConnecting: false,
    messages: [],
    error: null,

    // =========================
    // Game state
    // =========================
    isGameStarted: false,
    myRole: null,
    anotherAlien: null,

    currentStage: "lobby",
    currentTurn: 1,

    phaseSeconds: 60,
    timerEndMs: null,

    // intro / pending (game.service.js에서 사용)
    isIntroRoleShowing: false,
    pendingStage: null, // ✅ 예약용 유지

    // ✅ judgment 연출 전용
    judgmentPending: false,
    queuedNextStage: null,

    // Pirate (결과/타겟)
    pirateTargetUserId: null,
    pirateTargetName: null,

      pirateTargetUserId: null,
      pirateTargetName: null,
      hasPirateUsed: false,

    // AI pick highlight
    alienPickTargetUserId: null,

    // Death list
    deadUserIds: [],

    // ✅ AI_RESULT 저장 (ResultAi에서 표시)
    judgeResult: null,

    // Game over
    gameOverWinnerTeam: null,
    gameOverUserList: [],

    // =========================
    // Setters
    // =========================
    setRoomInfo: (roomInfo) => {
      const prev = get().roomInfo || {};
      const next =
        roomInfo && typeof roomInfo === "object"
          ? { ...prev, ...roomInfo }
          : prev;
      set({ roomInfo: next });
    },

    setUserList: (userList) =>
      set({ userList: Array.isArray(userList) ? userList : [] }),
    setMyInfo: (myInfo) => set({ myInfo: myInfo ?? null }),

    setMyUserId: (myUserId) => {
      const v = String(myUserId ?? "").trim();
      if (v) sessionStorage.setItem("userId", v);
      set({ myUserId: v || null });
    },

    setConnected: (v) => set({ isConnected: Boolean(v) }),
    setConnecting: (v) => set({ isConnecting: Boolean(v) }),
    setError: (err) => set({ error: err ?? null }),

    addMessage: (msg) => set({ messages: [...(get().messages || []), msg] }),
    clearMessages: () => set({ messages: [] }),
    addChatMessage: (msg) =>
      set({ messages: [...(get().messages || []), msg] }),

      pirateTargetUserId: null,
      pirateTargetName: null,
      hasPirateUsed: false,

    /**
     * ✅✅ setStage
     * - AI_RESULT는 stage 변경을 하지 않음 (game.service에서만 저장)
     * - judgment stage 요청이 오면: waiting 5초 강제 → judgment 커밋
     * - judgmentPending 동안 들어오는 stage는 queuedNextStage에 저장
     */
    setStage: (stage, meta) => {
      const next = STAGES.includes(stage) ? stage : "lobby";

      const state = get();
      const prev = state.currentStage;

      // ✅ judgment 연출(pending) 중
      if (state.judgmentPending) {
        // waiting 들어오는 건 의미 없음
        if (next === "waiting") return;

        // judgment가 또 오면 5초 보장을 위해 리셋
        if (next === "judgment") {
          startPendingJudgment(meta);
          return;
        }

        // 그 외(stage) 는 큐잉 (night/day/ending 등)
        queueNext(next, "incoming while judgmentPending", meta);
        return;
      }

      // ✅ judgment 요청이 오면: waiting 5초 → judgment
      if (next === "judgment") {
        startPendingJudgment(meta);
        return;
      }

      // ✅ 일반 stage 반영
      clearPendingTimer("normal setStage");

      if (prev === next) return;

      sessionStorage.setItem("stage", next);
      set(
        {
          currentStage: next,
          judgmentPending: false,
          queuedNextStage: null,
        },
        false,
        `lobby/setStage:${prev}->${next}`,
      );
    },

    setCurrentTurn: (turn) => {
      const t = Number(turn);
      if (Number.isFinite(t) && t >= 1) {
        sessionStorage.setItem("currentTurn", String(t));
        set({ currentTurn: t });
      }
    },

    setPhaseSeconds: (seconds) => {
      const s = Number(seconds);
      if (!Number.isFinite(s) || s <= 0) return;
      set({ phaseSeconds: Math.max(1, Math.floor(s)) });
    },

      pirateTargetUserId: null,
      pirateTargetName: null,
      hasPirateUsed: false,

    setIntroRoleShowing: (v) => set({ isIntroRoleShowing: Boolean(v) }),

    setMyRole: (role) => {
      const r = role ? String(role) : null;
      sessionStorage.setItem("role", r ?? "");
      set({ myRole: r });
    },

    setAnotherAlien: (userId) => {
      const uid = userId ? String(userId).trim() : "";
      sessionStorage.setItem("anotherAlien", uid);
      set({ anotherAlien: uid || null });
    },

    setAlienPickTargetUserId: (uid) =>
      set({ alienPickTargetUserId: uid ?? null }),

    addDeadUserId: (uid) => {
      const id = String(uid ?? "").trim();
      if (!id) return;
      const prev = get().deadUserIds || [];
      if (prev.includes(id)) return;
      set({ deadUserIds: [...prev, id] });
    },

    // ✅ AI_RESULT 저장용
    setJudgeResult: (payload) => set({ judgeResult: payload ?? null }),

    setPirateResult: ({ userId } = {}) => {
      const state = get();
      const targetUser = (state.userList || []).find(
        (u) => String(u.userId ?? u.id) === String(userId),
      );
      const targetName =
        targetUser?.nickname ||
        targetUser?.nickName ||
        targetUser?.name ||
        null;

      set({
        pirateTargetUserId: userId ?? null,
        pirateTargetName: targetName,
      });
    },

    clearPirateResult: () =>
      set({
        pirateTargetUserId: null,
        pirateTargetName: null,
      }),

    updateRoomStatus: (data) => {
      if (!data || typeof data !== "object") return;

      pirateTargetUserId: null,
      pirateTargetName: null,
      hasPirateUsed: false,

      const currentUsers = Number(data.currentUsers);
      const maxUsers = Number(data.maxUsers);

      const nextRoomInfo = {
        ...prev,
        hostId: data.hostId ?? prev.hostId ?? null,
        title: data.title ?? prev.title ?? "",
        currentUsers: Number.isFinite(currentUsers)
          ? currentUsers
          : (prev.currentUsers ?? 0),
        maxUsers: Number.isFinite(maxUsers) ? maxUsers : (prev.maxUsers ?? 8),
        status: data.status ?? prev.status ?? "WAITING",
      };

      set({
        roomInfo: nextRoomInfo,
        userList: Array.isArray(data.userList)
          ? data.userList
          : get().userList || [],
      });
    },

    setGameStarted: (data) => {
      clearPendingTimer("setGameStarted");

      const role = data?.role ?? null;
      const another = String(data?.another ?? "").trim();

      sessionStorage.setItem("role", role ?? "");
      sessionStorage.setItem("stage", "role");
      sessionStorage.setItem("anotherAlien", another ?? "");

      set({
        isGameStarted: true,
        myRole: role,
        anotherAlien: another || null,
        currentStage: "role",

        isIntroRoleShowing: true,

        pendingStage: null,
        judgmentPending: false,
        queuedNextStage: null,

        alienPickTargetUserId: null,
        deadUserIds: [],

        pirateTargetUserId: null,
        pirateTargetName: null,

        nightResultScenario: null,
        nightResultReason: null,
        nightResultUserId: null,
        nightResultUserName: null,

        judgeResult: null,

        gameOverWinnerTeam: null,
        gameOverUserList: [],
      });
    },

    startEnding: ({ winnerTeam, userList }) => {
      clearPendingTimer("startEnding");
      sessionStorage.setItem("stage", "ending");
      set({
        currentStage: "ending",
        judgmentPending: false,
        queuedNextStage: null,
        gameOverWinnerTeam: winnerTeam ?? null,
        gameOverUserList: Array.isArray(userList) ? userList : [],
      });
    },

    completeEnding: () => {
      clearPendingTimer("completeEnding");

      sessionStorage.removeItem("role");
      sessionStorage.removeItem("currentTurn");
      sessionStorage.removeItem("anotherAlien");
      sessionStorage.setItem("stage", "lobby");

      set({
        currentStage: "lobby",
        isGameStarted: false,

        myRole: null,
        anotherAlien: null,
        isIntroRoleShowing: false,

        pendingStage: null,
        judgmentPending: false,
        queuedNextStage: null,

        currentTurn: 1,

        phaseSeconds: 60,
        timerEndMs: null,

        pirateTargetUserId: null,
        pirateTargetName: null,

        nightResultScenario: null,
        nightResultReason: null,
        nightResultUserId: null,
        nightResultUserName: null,

        alienPickTargetUserId: null,
        deadUserIds: [],

        judgeResult: null,

        gameOverWinnerTeam: null,
        gameOverUserList: [],
      });
    },

    restoreFromSession: () => {
      clearPendingTimer("restoreFromSession");

      const userId = sessionStorage.getItem("userId");
      const role = sessionStorage.getItem("role") || null;
      const stageRaw = sessionStorage.getItem("stage") || "lobby";
      const turn = sessionStorage.getItem("currentTurn");
      const anotherAlien = sessionStorage.getItem("anotherAlien") || null;

      const stage = role ? stageRaw : "lobby";

      set({
        myUserId: userId || null,
        myRole: role,
        anotherAlien: anotherAlien || null,

        currentStage: STAGES.includes(stage) ? stage : "lobby",
        currentTurn: turn ? parseInt(turn, 10) : 1,

        isGameStarted: Boolean(role),

        isIntroRoleShowing: false,

        pendingStage: null,
        judgmentPending: false,
        queuedNextStage: null,

        pirateTargetUserId: null,
        pirateTargetName: null,

        nightResultScenario: null,
        nightResultReason: null,
        nightResultUserId: null,
        nightResultUserName: null,

        alienPickTargetUserId: null,
        deadUserIds: [],

        judgeResult: null,

        gameOverWinnerTeam: null,
        gameOverUserList: [],
      });
    },

    setNightResult: ({ scenario, reason, userId, userName } = {}) =>
      set({
        nightResultScenario: scenario ?? null,
        nightResultReason: reason ?? null,
        nightResultUserId: userId ?? null,
        nightResultUserName: userName ?? null,
      }),

    clearNightResult: () =>
      set({
        nightResultScenario: null,
        nightResultReason: null,
        nightResultUserId: null,
        nightResultUserName: null,
      }),

    resetLobby: () => {
      clearPendingTimer("resetLobby");

      sessionStorage.removeItem("role");
      sessionStorage.removeItem("stage");
      sessionStorage.removeItem("currentTurn");
      sessionStorage.removeItem("anotherAlien");
      sessionStorage.setItem("stage", "lobby");

      set({
        roomInfo: {
          hostId: null,
          title: "",
          currentUsers: 0,
          maxUsers: 8,
          status: "WAITING",
        },
        userList: [],
        myInfo: null,

        myRole: null,
        anotherAlien: null,
        isGameStarted: false,
        currentStage: "lobby",
        currentTurn: 1,

        phaseSeconds: 60,
        timerEndMs: null,
        isIntroRoleShowing: false,

        pendingStage: null,
        judgmentPending: false,
        queuedNextStage: null,

        pirateTargetUserId: null,
        pirateTargetName: null,

        nightResultScenario: null,
        nightResultReason: null,
        nightResultUserId: null,
        nightResultUserName: null,

        alienPickTargetUserId: null,
        deadUserIds: [],

        judgeResult: null,

        gameOverWinnerTeam: null,
        gameOverUserList: [],

        isConnected: false,
        isConnecting: false,
        messages: [],
        error: null,
      });
    },
  };
};

export const lobbySlice = createLobbySlice;

