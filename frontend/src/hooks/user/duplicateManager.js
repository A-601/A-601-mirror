// src/hooks/user/duplicateManager.js
import { useCallback, useRef, useState } from "react";
import { userService } from "../../api/services/user.service";

export function useDuplicateManager() {
  const [fieldErrors, setFieldErrors] = useState({});
  const [checking, setChecking] = useState({
    userId: false,
    email: false,
    nickname: false,
  });

  const seqRef = useRef({
    userId: 0,
    email: 0,
    nickname: 0,
  });

  const clearFieldError = useCallback((field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const checkUserId = useCallback(
    async (userId) => {
      const value = (userId ?? "").trim();
      if (!value) {
        clearFieldError("userId");
        return { ok: false, duplicate: false };
      }
      clearFieldError("userId");

      const seq = ++seqRef.current.userId;
      setChecking((p) => ({ ...p, userId: true }));

      try {
        const duplicate = await userService.checkUserIdDuplicate(value);
        if (seq !== seqRef.current.userId) return { ok: false, duplicate };

        setFieldErrors((prev) => {
          const next = { ...prev };
          if (duplicate) next.userId = "중복되는 아이디가 있습니다.";
          else delete next.userId;
          return next;
        });

        return { ok: true, duplicate };
      } catch {
        if (seq === seqRef.current.userId) {
          setFieldErrors((prev) => ({
            ...prev,
            userId: "아이디 중복 확인에 실패했습니다.",
          }));
        }
        return { ok: false, duplicate: false };
      } finally {
        if (seq === seqRef.current.userId) {
          setChecking((p) => ({ ...p, userId: false }));
        }
      }
    },
    [clearFieldError],
  );

  const checkEmail = useCallback(
    async (email) => {
      const value = (email ?? "").trim();
      if (!value) {
        clearFieldError("email");
        return { ok: false, duplicate: false };
      }

      clearFieldError("email");

      const seq = ++seqRef.current.email;
      setChecking((p) => ({ ...p, email: true }));

      try {
        const duplicate = await userService.checkUserEmailDuplicate(value);
        if (seq !== seqRef.current.email) return { ok: false, duplicate };

        setFieldErrors((prev) => {
          const next = { ...prev };
          if (duplicate) next.email = "중복되는 이메일이 있습니다.";
          else delete next.email;
          return next;
        });

        return { ok: true, duplicate };
      } catch {
        if (seq === seqRef.current.email) {
          setFieldErrors((prev) => ({
            ...prev,
            email: "이메일 중복 확인에 실패했습니다.",
          }));
        }
        return { ok: false, duplicate: false };
      } finally {
        if (seq === seqRef.current.email) {
          setChecking((p) => ({ ...p, email: false }));
        }
      }
    },
    [clearFieldError],
  );

  const checkNickname = useCallback(
    async (nickname) => {
      const value = (nickname ?? "").trim();
      if (!value) {
        clearFieldError("nickname");
        return { ok: false, duplicate: false };
      }

      clearFieldError("nickname");

      const seq = ++seqRef.current.nickname;
      setChecking((p) => ({ ...p, nickname: true }));

      try {
        const duplicate = await userService.checkUserNicknameDuplicate(value);
        if (seq !== seqRef.current.nickname) return { ok: false, duplicate };

        setFieldErrors((prev) => {
          const next = { ...prev };
          if (duplicate) next.nickname = "중복되는 닉네임이 있습니다.";
          else delete next.nickname;
          return next;
        });

        return { ok: true, duplicate };
      } catch {
        if (seq === seqRef.current.nickname) {
          setFieldErrors((prev) => ({
            ...prev,
            nickname: "닉네임 중복 확인에 실패했습니다.",
          }));
        }
        return { ok: false, duplicate: false };
      } finally {
        if (seq === seqRef.current.nickname) {
          setChecking((p) => ({ ...p, nickname: false }));
        }
      }
    },
    [clearFieldError],
  );

  return {
    fieldErrors,
    checking,
    checkUserId,
    checkEmail,
    checkNickname,
    clearFieldError,
  };
}
