import { useState } from "react"
import { mainManagers } from "../../hooks/main/mainManager"

export default function CreateRoomModal({ isOpen, onClose, onCreated }) {
  const [roomName, setRoomName] = useState("")
  const [roomCapacity, setRoomCapacity] = useState(6)
  const [isPrivate, setIsPrivate] = useState(false)
  const [pin, setPin] = useState("")

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  const capacityOptions = [
    { value: 6, label: "6" },
    { value: 8, label: "8" },
  ]

  const handleClose = () => {
    setRoomName("")
    setRoomCapacity(6)
    setIsPrivate(false)
    setPin("")
    setError("")
    setIsSubmitting(false)
    onClose?.()
  }

  const buildPayloadStrict = () => {
    // ✅ title: String
    const title = String(roomName ?? "").trim()

    // ✅ maxUsers: int
    const maxUsers = Number.parseInt(String(roomCapacity), 10)

    // ✅ isPrivate: Boolean
    const privateFlag = Boolean(isPrivate)

    // ✅ pin: String (비공개일 때만 필요/포함)
    const pinStr = String(pin ?? "").trim()

    if (!title) throw new Error("방 제목(title)은 필수입니다.")
    if (!Number.isInteger(maxUsers)) throw new Error("방 정원(maxUsers)은 정수여야 합니다.")
    if (![6, 8].includes(maxUsers)) throw new Error("방 정원(maxUsers)은 6 또는 8이어야 합니다.")

    if (privateFlag) {
      if (!pinStr) throw new Error("비공개방(isPrivate=true)일 때 pin은 필수입니다.")
      // 형식 제한이 명시되어 있지 않다면 아래 검증은 제거 가능
      if (!/^\d{4}$/.test(pinStr)) throw new Error("PIN은 숫자 4자리로 입력해주세요.")
      return { title, maxUsers, isPrivate: privateFlag, pin: pinStr }
    }

    // 공개방: pin 필드 자체를 전송하지 않음
    return { title, maxUsers, isPrivate: privateFlag }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")

    let payload
    try {
      payload = buildPayloadStrict()
    } catch (err) {
      setError(err?.message || "입력값이 올바르지 않습니다.")
      return
    }

    setIsSubmitting(true)
    try {
      const created = await mainManagers.createRoom(payload) // payload는 스펙 그대로
      console.log(created)
      onCreated?.(created)
      handleClose()
    } catch (err) {
      setError(err?.message || "방 생성 실패")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  // (스타일은 기존 그대로)
  const inputBgStyle =
    "bg-[#0c0713]/60 backdrop-blur-sm rounded-[10px] border border-[#ff0000]/30 shadow-inner focus:border-[#ff0000]/60 focus:shadow-[0_0_10px_rgba(255,0,0,0.3)] outline-none transition-all"
  const labelStyle = "w-[100px] font-normal text-white text-[22px] text-left"
  const inputWidthStyle = "w-[380px]"
  const buttonBaseStyle =
    "w-[182px] h-[54px] rounded-[10px] border border-[#ff0000]/20 font-medium text-[22px] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <div
        className="relative bg-[#0c0713e6] rounded-[24px] border border-[#ff0000] shadow-[0px_0px_40px_rgba(83,7,14,0.6)] p-[40px] flex flex-col items-center justify-center"
        style={{ width: "700px", height: "600px" }}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-[25px] items-center w-full">
          {/* title */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <label className={labelStyle}>방 이름</label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className={`${inputWidthStyle} h-[52px] px-[15px] text-white text-[18px] placeholder:opacity-30 ${inputBgStyle} border-2`}
              required
              disabled={isSubmitting}
            />
          </div>

          {/* maxUsers */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <span className={labelStyle}>방 인원</span>
            <div className="flex gap-[16px] w-[380px]">
              {capacityOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRoomCapacity(option.value)}
                  disabled={isSubmitting}
                  className={`${buttonBaseStyle} flex-1 ${
                    roomCapacity === option.value
                      ? "bg-gradient-to-br from-[#cc0000] to-[#8b0000] border-[#ff0000] text-white shadow-[0_0_15px_rgba(255,0,0,0.4)]"
                      : "bg-[#1a0b16]/70 border-[#d50a0a8a] text-[#ffffff33]"
                  } border-2`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* isPrivate */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <span className={labelStyle}>잠금</span>
            <div className="flex gap-[16px] w-[380px]">
              {["공개", "비공개"].map((type) => {
                const selected = type === "비공개" ? isPrivate : !isPrivate
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setIsPrivate(type === "비공개")}
                    disabled={isSubmitting}
                    className={`${buttonBaseStyle} flex-1 border-2 ${
                      selected
                        ? "bg-gradient-to-br from-[#cc0000] to-[#8b0000] border-[#ff0000] text-white shadow-[0_0_15px_rgba(255,0,0,0.4)]"
                        : "bg-[#1a0b16]/70 border-[#d50a0a8a] text-[#ffffff33]"
                    }`}
                  >
                    {type}
                  </button>
                )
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
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} // ✅ pin은 String이지만 숫자만 입력되게
              className={`${inputWidthStyle} h-[52px] px-[15px] text-white text-[18px] placeholder:opacity-70 ${inputBgStyle} border-2`}
              disabled={!isPrivate || isSubmitting}
            />
          </div>

          {!!error && <div className="w-full text-center text-[16px] text-[#ff6b6b]">{error}</div>}

          <div className="flex justify-center gap-[30px] mt-[20px]">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="w-[160px] h-[56px] rounded-[10px] border border-solid border-[#ff1c1c] shadow-[0px_4px_33.1px_20px_#f8747433] bg-[radial-gradient(50%_50%_at_49%_50%,rgba(180,0,0,0.7)_4%,rgba(90,3,9,1)_29%,rgba(12,7,19,1)_100%)] font-medium text-white text-[22px]"
            >
              취소
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-[160px] h-[56px] rounded-[10px] border border-solid border-[#ff1c1c] bg-gradient-to-b from-[#ff0000] via-[#890309] to-[#0c0713] text-white text-[22px] font-medium shadow-[0px_0px_20px_#f87474] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "생성중..." : "생성완료"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
