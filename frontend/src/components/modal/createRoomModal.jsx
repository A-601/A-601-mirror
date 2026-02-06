// src/components/modal/createRoomModal.jsx
import { message } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { mainManagers, useJoinRoomFlow } from "../../hooks/main/mainManager";
import { useRoomStore } from "../../store";

export default function CreateRoomModal({ isOpen, onClose, onCreated }) {
  const navigate = useNavigate();
  const setJoinInfo = useRoomStore((s) => s.setJoinInfo);

  const joinFlow = useJoinRoomFlow({
    navigate,
    messageApi: message,
    setJoinInfo,
  });

  const [roomName, setRoomName] = useState("");
  const [roomCapacity, setRoomCapacity] = useState(6);
  const [isPrivate, setIsPrivate] = useState(false);
  const [pin, setPin] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [titleCheckLoading, setTitleCheckLoading] = useState(false);
  const [isTitleDuplicate, setIsTitleDuplicate] = useState(false);
  const [titleCheckMsg, setTitleCheckMsg] = useState("");

  const capacityOptions = useMemo(
    () => [
      { value: 6, label: "6" },
      { value: 8, label: "8" },
    ],
    [],
  );

  const titleTrimmed = useMemo(() => String(roomName ?? "").trim(), [roomName]);

  const isTitleTooShort = useMemo(
    () => titleTrimmed.length > 0 && titleTrimmed.length < 2,
    [titleTrimmed],
  );

  // ✅ 20자 초과 제한 추가
  const isTitleTooLong = useMemo(
    () => titleTrimmed.length > 20,
    [titleTrimmed],
  );

  const resetTitleCheck = useCallback(() => {
    setTitleCheckLoading(false);
    setIsTitleDuplicate(false);
    setTitleCheckMsg("");
  }, []);

  const handleClose = useCallback(() => {
    setRoomName("");
    setRoomCapacity(6);
    setIsPrivate(false);
    setPin("");
    setError("");
    setIsSubmitting(false);
    resetTitleCheck();
    onClose?.();
  }, [onClose, resetTitleCheck]);

  // 방 이름 입력 시 중복 체크
  useEffect(() => {
    if (!isOpen) return;

    const t = titleTrimmed;

    if (!t) {
      resetTitleCheck();
      return;
    }

    if (t.length < 2) {
      setTitleCheckLoading(false);
      setIsTitleDuplicate(false);
      setTitleCheckMsg("방 이름을 2자 이상 입력해주세요.");
      return;
    }

    // ✅ 20자 초과 시: 중복 체크 진행하지 않고 경고만 표시
    if (t.length > 20) {
      setTitleCheckLoading(false);
      setIsTitleDuplicate(false);
      setTitleCheckMsg("방 이름은 최대 20자까지 입력할 수 있습니다.");
      return;
    }

    setTitleCheckLoading(true);
    setTitleCheckMsg("");

    const timer = setTimeout(async () => {
      try {
        const dup = await mainManagers.checkRoomTitleDuplicate(t);
        setIsTitleDuplicate(dup);
        setTitleCheckMsg(
          dup ? "이미 사용 중인 방 이름입니다." : "사용 가능한 방 이름입니다.",
        );
      } catch (err) {
        setIsTitleDuplicate(false);
        setTitleCheckMsg(err?.message || "방 이름 중복 확인에 실패했습니다.");
      } finally {
        setTitleCheckLoading(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [isOpen, titleTrimmed, resetTitleCheck]);

  const buildPayloadStrict = useCallback(() => {
    const title = titleTrimmed;
    const maxUsers = Number.parseInt(String(roomCapacity), 10);
    const privateFlag = Boolean(isPrivate);
    const pinStr = String(pin ?? "").trim();

    if (!title) throw new Error("방 제목(title)은 필수입니다.");
    if (title.length < 2) throw new Error("방 이름은 2자 이상 입력해주세요.");

    // ✅ 20자 초과 방어 (제출/우회 방지)
    if (title.length > 20)
      throw new Error("방 이름은 최대 20자까지 입력할 수 있습니다.");

    if (!Number.isInteger(maxUsers))
      throw new Error("방 정원(maxUsers)은 정수여야 합니다.");
    if (![6, 8].includes(maxUsers))
      throw new Error("방 정원(maxUsers)은 6 또는 8이어야 합니다.");

    if (privateFlag) {
      if (!pinStr) throw new Error("비공개방일 때 pin은 필수입니다.");
      if (!/^\d{4}$/.test(pinStr))
        throw new Error("PIN은 숫자 4자리로 입력해주세요.");
      return { title, maxUsers, isPrivate: privateFlag, pin: pinStr };
    }

    return { title, maxUsers, isPrivate: privateFlag };
  }, [titleTrimmed, roomCapacity, isPrivate, pin]);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setError("");

      let payload;
      try {
        payload = buildPayloadStrict();
      } catch (err) {
        setError(err?.message || "입력값이 올바르지 않습니다.");
        return;
      }

      setIsSubmitting(true);
      try {
        // 제출 직전 최종 중복 체크
        const dup = await mainManagers.checkRoomTitleDuplicate(payload.title);
        if (dup) {
          setIsTitleDuplicate(true);
          setTitleCheckMsg("이미 사용 중인 방 이름입니다.");
          setError("이미 사용 중인 방 이름입니다.");
          return;
        }

        // 1) 방 생성
        const created = await mainManagers.createRoom(payload);

        const createdRoomId =
          created?.roomId ??
          created?.result?.roomId ??
          created?.data?.roomId ??
          created?.id;

        if (!createdRoomId) throw new Error("생성된 roomId가 없습니다.");

        // 2) 생성 직후 참가(공통 join flow 사용)
        const passwordForJoin = payload.isPrivate ? payload.pin : "";
        const joinRes = await joinFlow({
          roomId: createdRoomId,
          password: passwordForJoin,
        });

        if (!joinRes?.ok) {
          setError("방 생성 후 참가에 실패했습니다.");
          return;
        }

        onCreated?.(created);
        handleClose();
      } catch (err) {
        setError(err?.message || "방 생성 실패");
      } finally {
        setIsSubmitting(false);
      }
    },
    [buildPayloadStrict, joinFlow, onCreated, handleClose],
  );

  if (!isOpen) return null;

  const inputBgStyle =
    "bg-[#140000]/80 border-2 border-[#331111] shadow-[inset_0_0_15px_rgba(0,0,0,0.6)] focus:border-[var(--color-red)] focus:shadow-[inset_0_0_15px_rgba(0,0,0,0.6),0_0_10px_rgba(255,0,0,0.3)] outline-none transition-all";
  const labelStyle =
    "w-[90px] font-normal text-[var(--color-red)] text-[16px] text-left uppercase tracking-wider";
  const inputWidthStyle = "w-[320px]";
  const buttonBaseStyle =
    "w-[150px] h-[48px] font-medium text-[18px] transition-all duration-100 active:translate-y-1 active:shadow-[0_2px_5px_rgba(0,0,0,0.5)]";

  const submitDisabled =
    isSubmitting ||
    titleCheckLoading ||
    isTitleDuplicate ||
    !titleTrimmed ||
    isTitleTooShort ||
    isTitleTooLong; // ✅ 20자 초과 시 생성 불가

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div
        className="relative bg-[#1a0a0a] flex flex-col items-center justify-center scanline-effect"
        style={{
          width: "530px",
          height: "440px",
          border: "4px solid #441515",
          borderImage:
            "linear-gradient(to bottom right, #773333, #331010, #773333) 1",
          boxShadow:
            "inset 0 0 30px rgba(0,0,0,0.5), 0 0 40px rgba(255, 0, 0, 0.2)",
          padding: "30px",
        }}
      >
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-[18px] items-center w-full"
        >
          {/* title */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <label
              className={labelStyle}
              style={{ fontFamily: "Orbitron, sans-serif" }}
            >
              TITLE
            </label>
            <input
              type="text"
              value={roomName}
              placeholder="방 이름을 입력하세요"
              onChange={(e) => setRoomName(e.target.value)}
              className={`${inputWidthStyle} h-[48px] !pl-3 pr-[15px] text-white text-[16px] placeholder:opacity-30 ${inputBgStyle}`}
              style={{ fontFamily: '"Noto Sans KR", sans-serif' }}
              required
              disabled={isSubmitting}
            />
          </div>

          {!!titleCheckMsg && (
            <div
              className={`w-[430px] text-left text-[13px] ${
                titleCheckLoading
                  ? "text-[#ffffff66]"
                  : isTitleDuplicate || isTitleTooShort || isTitleTooLong
                    ? "text-[#ff6b6b]"
                    : "text-[#7CFF7C]"
              }`}
            >
              {titleCheckLoading ? "중복 확인 중..." : titleCheckMsg}
            </div>
          )}

          {/* maxUsers */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <span
              className={labelStyle}
              style={{ fontFamily: "Orbitron, sans-serif" }}
            >
              USER
            </span>
            <div className="flex gap-[16px] w-[320px]">
              {capacityOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRoomCapacity(option.value)}
                  disabled={isSubmitting}
                  className={`${buttonBaseStyle} flex-1 cursor-pointer ${
                    roomCapacity === option.value
                      ? "text-white shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                      : "text-[#ffffff55]"
                  }`}
                  style={{
                    background:
                      roomCapacity === option.value
                        ? "linear-gradient(to bottom, #550000, #220000)"
                        : "linear-gradient(to bottom, #330000, #1a0000)",
                    border:
                      roomCapacity === option.value
                        ? "2px solid var(--color-red)"
                        : "2px solid var(--color-red-dark)",
                    fontFamily: "Orbitron, sans-serif",
                    textShadow:
                      roomCapacity === option.value
                        ? "0 0 5px var(--color-red)"
                        : "none",
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* isPrivate */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <span
              className={labelStyle}
              style={{ fontFamily: "Orbitron, sans-serif" }}
            >
              LOCK
            </span>
            <div className="flex gap-[16px] w-[320px]">
              {["PUBLIC", "PRIVATE"].map((type) => {
                const selected = type === "PRIVATE" ? isPrivate : !isPrivate;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setIsPrivate(type === "PRIVATE")}
                    disabled={isSubmitting}
                    className={`${buttonBaseStyle} flex-1 cursor-pointer ${
                      selected
                        ? "text-white shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                        : "text-[#ffffff55]"
                    }`}
                    style={{
                      background: selected
                        ? "linear-gradient(to bottom, #550000, #220000)"
                        : "linear-gradient(to bottom, #330000, #1a0000)",
                      border: selected
                        ? "2px solid var(--color-red)"
                        : "2px solid var(--color-red-dark)",
                      fontFamily: "Orbitron, sans-serif",
                      textShadow: selected
                        ? "0 0 5px var(--color-red)"
                        : "none",
                    }}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* pin */}
          <div
            className={`flex items-center justify-center w-full gap-[20px] transition-all duration-300 ${
              isPrivate ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            <label
              className={labelStyle}
              style={{ fontFamily: "Orbitron, sans-serif" }}
            >
              PIN
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              placeholder="숫자 4자리"
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              className={`${inputWidthStyle} h-[48px] !pl-3 pr-[15px] text-white text-[16px] placeholder:opacity-50 ${inputBgStyle}`}
              style={{
                fontFamily: "Orbitron, sans-serif",
                letterSpacing: "4px",
              }}
              disabled={!isPrivate || isSubmitting}
            />
          </div>

          {!!error && (
            <div className="w-full text-center text-[14px] text-[#ff6b6b]">
              {error}
            </div>
          )}

          <div className="flex justify-center gap-[24px] mt-[20px]">
            {/* 취소 버튼 */}
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="w-[140px] h-[48px] font-bold text-white text-[16px] transition-all duration-100 active:translate-y-1 cursor-pointer uppercase tracking-wider hover:shadow-[0_0_20px_rgba(255,0,0,0.4)]"
              style={{
                fontFamily: 'Orbitron, "Noto Sans KR", sans-serif',
                background: "linear-gradient(to bottom, #330000, #1a0000)",
                border: "2px solid #331111",
                boxShadow: "0 4px 8px rgba(0,0,0,0.5)",
              }}
            >
              취소
            </button>

            {/* 생성완료 버튼 */}
            <button
              type="submit"
              disabled={submitDisabled}
              className="w-[140px] h-[48px] text-white text-[16px] font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-100 active:translate-y-1 cursor-pointer uppercase tracking-wider hover:shadow-[0_0_20px_rgba(255,0,0,0.5)]"
              style={{
                fontFamily: 'Orbitron, "Noto Sans KR", sans-serif',
                background: "linear-gradient(to bottom, #550000, #220000)",
                border: "2px solid var(--color-red)",
                boxShadow: "0 4px 8px rgba(0,0,0,0.5)",
                textShadow: "0 0 5px var(--color-red)",
              }}
            >
              {isSubmitting
                ? "CREATING..."
                : titleCheckLoading
                  ? "CHECKING..."
                  : "만들기"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
