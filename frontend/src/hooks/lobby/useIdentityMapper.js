import { useCallback, useMemo } from "react";

const toStr = (v) => String(v ?? "").trim();

export function useIdentityMapper(userList) {
  const list = Array.isArray(userList) ? userList : [];

  const maps = useMemo(() => {
    const byUserId = new Map(); // "5" -> "Player5"
    const byIdentity = new Map(); // "Player5" -> "5"

    for (const u of list) {
      const uid = toStr(u?.userId);
      const nick = toStr(u?.nickName);
      if (uid) byUserId.set(uid, nick || uid);
      if (nick) byIdentity.set(nick, uid);
    }
    return { byUserId, byIdentity };
  }, [list]);

  const userIdToIdentity = useCallback(
    (userId) => {
      const uid = toStr(userId);
      if (!uid) return "";
      return toStr(maps.byUserId.get(uid)) || "";
    },
    [maps],
  );

  const identityToUserId = useCallback(
    (identity) => {
      const id = toStr(identity);
      if (!id) return "";
      if (/^\d+$/.test(id)) return id;
      return toStr(maps.byIdentity.get(id)) || "";
    },
    [maps],
  );

  const normalizeToUserId = useCallback(
    (value) => {
      const v = toStr(value);
      if (!v) return "";
      if (/^\d+$/.test(v)) return v;
      return identityToUserId(v);
    },
    [identityToUserId],
  );

  const normalizeToIdentity = useCallback(
    (value) => {
      const v = toStr(value);
      if (!v) return "";
      if (/^\d+$/.test(v)) return userIdToIdentity(v);
      return v;
    },
    [userIdToIdentity],
  );

  return {
    userIdToIdentity,
    identityToUserId,
    normalizeToUserId,
    normalizeToIdentity,
  };
}
