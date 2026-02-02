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

    if (!Number.isInteger(maxUsers))
      throw new Error("방 정원(maxUsers)은 정수여야 합니다.");
    if (![6, 8].includes(maxUsers))
      throw new Error("방 정원(maxUsers)은 6 또는 8이어야 합니다.");

    if (privateFlag) {
      if (!pinStr)
        throw new Error("비공개방(isPrivate=true)일 때 pin은 필수입니다.");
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
    "bg-[#0c0713]/60 backdrop-blur-sm rounded-[10px] border border-[#ff0000]/30 shadow-inner focus:border-[#ff0000]/60 focus:shadow-[0_0_10px_rgba(255,0,0,0.3)] outline-none transition-all";
  const labelStyle = "w-[90px] font-normal text-white text-[20px] text-left";
  const inputWidthStyle = "w-[320px]";
  const buttonBaseStyle =
    "w-[150px] h-[48px] rounded-[10px] font-medium text-[18px] transition-all duration-100 active:translate-y-1 active:shadow-[0_2px_5px_rgba(0,0,0,0.5)]";

  const submitDisabled =
    isSubmitting ||
    titleCheckLoading ||
    isTitleDuplicate ||
    !titleTrimmed ||
    isTitleTooShort;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <div
        className="relative bg-[#0c0713e6] rounded-[24px] border border-[#ff0000] shadow-[0px_0px_40px_rgba(83,7,14,0.6)] p-[30px] flex flex-col items-center justify-center"
        style={{ width: "580px", height: "480px" }}
      >
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-[18px] items-center w-full"
        >
          {/* title */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <label className={labelStyle}>방 이름</label>
            {/* 기존 className에 pl-5 추가 */}
            <input
              type="text"
              value={roomName}
              placeholder="방 이름을 입력하세요" 
              onChange={(e) => setRoomName(e.target.value)}
              className={`${inputWidthStyle} h-[48px] !pl-3 pr-[15px] text-white text-[16px] placeholder:opacity-30 ${inputBgStyle} border-2`}
              required
              disabled={isSubmitting}
            />
          </div>

          {!!titleCheckMsg && (
            <div
              className={`w-[430px] text-left text-[13px] ${
                titleCheckLoading
                  ? "text-[#ffffff66]"
                  : isTitleDuplicate || isTitleTooShort
                    ? "text-[#ff6b6b]"
                    : "text-[#7CFF7C]"
              }`}
            >
              {titleCheckLoading ? "중복 확인 중..." : titleCheckMsg}
            </div>
          )}

          {/* maxUsers */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <span className={labelStyle}>방 인원</span>
            <div className="flex gap-[16px] w-[320px]">
              {capacityOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRoomCapacity(option.value)}
                  disabled={isSubmitting}
                  className={`${buttonBaseStyle} flex-1 ${
                    roomCapacity === option.value
                      ? "text-white shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                      : "text-[#ffffff55]"
                  }`}
                  style={{
                    background: roomCapacity === option.value
                      ? 'linear-gradient(to bottom, #550000, #220000)'
                      : 'linear-gradient(to bottom, #330000, #1a0000)',
                    border: roomCapacity === option.value
                      ? '2px solid var(--color-red)'
                      : '2px solid var(--color-red-dark)',
                    fontFamily: 'Orbitron, sans-serif',
                    textShadow: roomCapacity === option.value
                      ? '0 0 5px var(--color-red)'
                      : 'none',
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* isPrivate */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <span className={labelStyle}>잠금</span>
            <div className="flex gap-[16px] w-[320px]">
              {["공개", "비공개"].map((type) => {
                const selected = type === "비공개" ? isPrivate : !isPrivate;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setIsPrivate(type === "비공개")}
                    disabled={isSubmitting}
                    className={`${buttonBaseStyle} flex-1 ${
                      selected
                        ? "text-white shadow-[0_4px_8px_rgba(0,0,0,0.5)]"
                        : "text-[#ffffff55]"
                    }`}
                    style={{
                      background: selected
                        ? 'linear-gradient(to bottom, #550000, #220000)'
                        : 'linear-gradient(to bottom, #330000, #1a0000)',
                      border: selected
                        ? '2px solid var(--color-red)'
                        : '2px solid var(--color-red-dark)',
                      fontFamily: 'Orbitron, sans-serif',
                      textShadow: selected
                        ? '0 0 5px var(--color-red)'
                        : 'none',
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
            <label className={labelStyle}>PIN</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              placeholder="숫자 4자리" 
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              className={`${inputWidthStyle} h-[48px] !pl-3 pr-[15px] text-white text-[16px] placeholder:opacity-70 ${inputBgStyle} border-2`}
              disabled={!isPrivate || isSubmitting}
            />
          </div>

          {!!error && (
            <div className="w-full text-center text-[14px] text-[#ff6b6b]">
              {error}
            </div>
          )}

          <div className="flex justify-center gap-[24px] mt-[10px]">
            {/* 취소 버튼 */}
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="w-[140px] h-[48px] rounded-[10px] border border-solid border-[#ff1c1c] shadow-[0px_4px_20px_0px_rgba(248,116,116,0.2)] bg-[radial-gradient(50%_50%_at_49%_50%,rgba(180,0,0,0.7)_4%,rgba(90,3,9,1)_29%,rgba(12,7,19,1)_100%)] font-bold text-white text-[18px] transition-all duration-100 active:translate-y-1 hover:brightness-125"
              style={{ fontFamily: 'Orbitron, "Noto Sans KR", sans-serif' }} 
            >
              취소
            </button>

            {/* 생성완료 버튼 */}
            <button
              type="submit"
              disabled={submitDisabled}
              className="w-[140px] h-[48px] rounded-[10px] border border-solid border-[#ff1c1c] bg-gradient-to-b from-[#ff0000] via-[#890309] to-[#0c0713] text-white text-[18px] font-bold shadow-[0px_0px_20px_rgba(248,116,116,0.5)] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-100 active:translate-y-1 hover:brightness-125"
              style={{ 
                fontFamily: 'Orbitron, "Noto Sans KR", sans-serif', 
                textShadow: '0 0 8px rgba(255, 0, 0, 0.6)' 
              }}
            >
              {isSubmitting
                ? "생성중..."
                : titleCheckLoading
                  ? "확인중..."
                  : "생성완료"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
