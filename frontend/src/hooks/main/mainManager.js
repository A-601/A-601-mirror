// src/hooks/main/mainManager.js
import { useCallback, useMemo } from "react";
import { roomService } from "../../api/services/room.service";

/**
 * API 통신 (thin wrapper)
 */
export const mainManagers = {
  async getRoomList(page = 1) {
    try {
      return await roomService.fetchRoomList(page);
    } catch (err) {
      throw new Error(err?.message || "방 목록 조회 중 오류가 발생했습니다.");
    }
  },

  async createRoom(payload) {
    try {
      return await roomService.createRoom(payload);
    } catch (err) {
      throw new Error(err?.message || "방 생성 중 오류가 발생했습니다.");
    }
  },

  async searchRoomList(title, page = 1) {
    try {
      return await roomService.searchRoomList(title, page);
    } catch (err) {
      throw new Error(err?.message || "방 검색 중 오류가 발생했습니다.");
    }
  },

  async checkCanJoin(roomId) {
    try {
      return await roomService.checkCanJoin(roomId);
    } catch (err) {
      throw new Error(err?.message || "방 참가 가능 여부 확인 실패");
    }
  },

  async joinRoom(payload) {
    try {
      return await roomService.joinRoom(payload);
    } catch (err) {
      throw new Error(err?.message || "방 참가 요청 실패");
    }
  },

  async checkRoomTitleDuplicate(title) {
    const data = await roomService.checkTitleDuplicate(title);
    return Boolean(data?.isDuplicate);
  },
};

/**
 * ✅ 공통 Join Flow
 * - GameMain / CreateRoomModal / (추후 Lobby 새로고침 복구)에서 재사용 가능
 * - joinPassword를 sessionStorage(persist)로 저장해 새로고침 복구에 활용
 */
export function useJoinRoomFlow({ navigate, messageApi, setJoinInfo }) {
  return useCallback(
    async ({ roomId, password = "" }) => {
      const rid = String(roomId ?? "").trim();
      const pw = String(password ?? "");

      if (!rid) {
        messageApi?.error?.("roomId가 없습니다.");
        return { ok: false, reason: "NO_ROOM_ID" };
      }

      try {
        const check = await mainManagers.checkCanJoin(rid);
        if (!check?.canJoin) {
          messageApi?.warning?.("현재 참가할 수 없는 방입니다.");
          return { ok: false, reason: "CANNOT_JOIN", payload: check };
        }

        const res = await mainManagers.joinRoom({ roomId: rid, password: pw });

        if (res?.message && res.message !== "참가 성공") {
          messageApi?.warning?.(res?.message || "참가할 수 없습니다.");
          return { ok: false, reason: "JOIN_REJECTED", payload: res };
        }

        // 여기서 joinPassword를 항상 저장 (공개방이면 "", 비공개방이면 pin)
        setJoinInfo({
          roomId: res?.roomId ?? rid,
          liveKitUrl: res?.liveKitUrl ?? "",
          token: res?.token ?? "",
          joinPassword: pw,
        });

        navigate(`/lobby/${res?.roomId ?? rid}`);
        return { ok: true, payload: res };
      } catch (err) {
        messageApi?.error?.(err?.message || "방 참가 실패");
        return { ok: false, reason: "ERROR", error: err };
      }
    },
    [navigate, messageApi, setJoinInfo],
  );
}

/**
 * Main 페이지의 페이지 동작(검색/갱신/퀵스타트)
 * - UI 모달 open/close 같은 건 pages에서 처리
 */
export function useMainActions({
  messageApi,
  roomsSnapshot,
  setSearchKeyword,
  setRefreshKey,
  joinFlow,
}) {
  const joinableRooms = useMemo(() => {
    const list = Array.isArray(roomsSnapshot) ? roomsSnapshot : [];
    return list.filter((r) => {
      const isPrivate = Boolean(r?.isPrivate);
      const curr = Number(r?.currUsers ?? 0);
      const max = Number(r?.maxUsers ?? 0);
      const status = String(r?.status ?? "WAITING");

      if (isPrivate) return false;
      if (status !== "WAITING") return false;
      if (
        Number.isFinite(curr) &&
        Number.isFinite(max) &&
        max > 0 &&
        curr >= max
      )
        return false;
      if (!r?.roomId) return false;
      return true;
    });
  }, [roomsSnapshot]);

  const handleSearch = useCallback(
    (keyword) => {
      setSearchKeyword(String(keyword ?? "").trim());
    },
    [setSearchKeyword],
  );

  const handleRefresh = useCallback(() => {
    setRefreshKey((v) => v + 1);
  }, [setRefreshKey]);

  const handleQuickStart = useCallback(async () => {
    if (!joinableRooms.length) {
      messageApi?.info?.("현재 빠른 참가 가능한 공개 방이 없습니다.");
      return;
    }
    const idx = Math.floor(Math.random() * joinableRooms.length);
    const picked = joinableRooms[idx];
    await joinFlow({ roomId: picked?.roomId, password: "" });
  }, [joinableRooms, joinFlow, messageApi]);

  return { handleSearch, handleRefresh, handleQuickStart };
}
