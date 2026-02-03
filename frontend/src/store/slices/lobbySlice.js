// src/store/slices/lobbySlice.js

// ✅ 프로젝트에서 이미 쓰는 STAGES가 있다면 그대로 두고 아래 항목만 추가하면 됨.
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

// ✅✅ 중요:
// store/index.js 에서 `import { createLobbySlice } from "./slices/lobbySlice";` 를 쓰고 있으므로
// 이 파일은 반드시 `createLobbySlice` named export 를 제공해야 함.
export const createLobbySlice = (set, get) => ({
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
    set({ currentStage: next });
  },

  setPendingStage: (stage) => set({ pendingStage: stage ?? null }),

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

  setTimerEndMs: (ms) => {
    const v = Number(ms);
    if (!Number.isFinite(v) || v <= 0) {
      set({ timerEndMs: null });
      return;
    }
    set({ timerEndMs: v });
  },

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

  setJudgeResult: (payload) => set({ judgeResult: payload ?? null }),

setPirateResult: ({ userId } = {}) => {
    // 현재 스토어의 userList에서 해당 userId를 가진 사용자 객체 찾기
    const state = get();
    const targetUser = (state.userList || []).find(
      (u) => String(u.userId ?? u.id) === String(userId)
    );

    // 찾은 사용자의 닉네임 추출 (다양한 필드명 대응)
    const targetName = targetUser?.nickname || targetUser?.nickName || targetUser?.name || null;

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

  setHasPirateUsed: (v) => set({ hasPirateUsed: Boolean(v) }),

  // =========================
  // ✅✅ COMPAT: GAME_STATUS handler
  // =========================
  updateRoomStatus: (data) => {
    if (!data || typeof data !== "object") return;

    const prev = get().roomInfo || {};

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

  // =========================
  // GAME_START handler
  // =========================
  setGameStarted: (data) => {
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

      alienPickTargetUserId: null,
      deadUserIds: [],

      pirateTargetUserId: null,
      pirateTargetName: null,
      hasPirateUsed: false,

      nightResultScenario: null,
      nightResultReason: null,
      nightResultUserId: null,
      nightResultUserName: null,

      judgeResult: null,

      gameOverWinnerTeam: null,
      gameOverUserList: [],
    });
  },

  // =========================
  // Ending
  // =========================
  startEnding: ({ winnerTeam, userList }) => {
    sessionStorage.setItem("stage", "ending");
    set({
      currentStage: "ending",
      gameOverWinnerTeam: winnerTeam ?? null,
      gameOverUserList: Array.isArray(userList) ? userList : [],
    });
  },

  // ✅ 7초 후 호출: lobby로 돌아가며 “게임 내부 정보” 정리
  completeEnding: () => {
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

      currentTurn: 1,

      phaseSeconds: 60,
      timerEndMs: null,

      pirateTargetUserId: null,
      pirateTargetName: null,
      hasPirateUsed: false,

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

  // =========================
  // Session Restore
  // =========================
  restoreFromSession: () => {
    const userId = sessionStorage.getItem("userId");
    const role = sessionStorage.getItem("role") || null;
    const stageRaw = sessionStorage.getItem("stage") || "lobby";
    const turn = sessionStorage.getItem("currentTurn");
    const anotherAlien = sessionStorage.getItem("anotherAlien") || null;

    // ✅ role이 없는데 stage만 남아있으면 로비로 정리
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

      pirateTargetUserId: null,
      pirateTargetName: null,
      hasPirateUsed: false,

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

  // =========================
  // Night Result helpers
  // =========================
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

  // =========================
  // Hard Reset (방 나가기 등)
  // =========================
  resetLobby: () => {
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

      pirateTargetUserId: null,
      pirateTargetName: null,
      hasPirateUsed: false,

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
});

// (선택) 과거 코드 호환용
export const lobbySlice = createLobbySlice;

