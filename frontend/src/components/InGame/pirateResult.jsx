import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '../../store'
import milhangjaSkill from '../../assets/milhangjaSkill.mp4'

export default function PirateResult() {
  const [showText, setShowText] = useState(false)
  const [displayedText, setDisplayedText] = useState("")
  const [typingComplete, setTypingComplete] = useState(false)
  const [fixedMessage, setFixedMessage] = useState("") // ✅ 멘트 고정용 상태 추가
  const timerRef = useRef(null)

  const pirateTargetName = useAppStore((s) => s.pirateTargetName)
  const pirateTargetUserId = useAppStore((s) => s.pirateTargetUserId)
  const userList = useAppStore((s) => s.userList)

  // 1. 현재 시점의 타겟 이름 계산
  const targetName = useMemo(() => {
    if (pirateTargetName) return pirateTargetName;
    if (pirateTargetUserId && Array.isArray(userList)) {
      const found = userList.find((p) => String(p.userId ?? p.id) === String(pirateTargetUserId));
      return found?.nickname || found?.nickName || found?.name || '누군가';
    }
    return '누군가';
  }, [pirateTargetName, pirateTargetUserId, userList]);

  // 2. 텍스트가 보여야 할 시점에 딱 한 번만 메시지 확정
  useEffect(() => {
    if (showText && !fixedMessage) {
      setFixedMessage(`밀항자가 ${targetName}에게 총을 쐈습니다. 즉시 밤으로 전환됩니다.`);
    }
  }, [showText, targetName, fixedMessage]);

  // 3. 비디오 종료 처리
  useEffect(() => {
    timerRef.current = setTimeout(() => {
      setShowText(true)
    }, 2000)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  // 4. 타이핑 애니메이션 (fixedMessage를 기준으로 실행)
  useEffect(() => {
    // fixedMessage가 결정되기 전까지는 실행하지 않음
    if (!showText || !fixedMessage) return

    setDisplayedText("")
    setTypingComplete(false)

    let currentIndex = 0
    const typingInterval = setInterval(() => {
      if (currentIndex < fixedMessage.length) {
        setDisplayedText(fixedMessage.slice(0, currentIndex + 1))
        currentIndex++
      } else {
        clearInterval(typingInterval)
        setTypingComplete(true)
      }
    }, 80)

    return () => clearInterval(typingInterval)
  }, [showText, fixedMessage]) // ✅ 이제 message 대신 fixedMessage를 감시합니다.

  const handleVideoEnd = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setShowText(true)
  }

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
      style={{ backgroundColor: '#050000' }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&display=swap');
        @keyframes blink {
          from, to { border-color: transparent; }
          50% { border-color: #ff3333; }
        }
        .typing-text {
          font-size: 1.5rem;
          font-weight: bold;
          letter-spacing: 2px;
          white-space: nowrap;
          border-right: 3px solid #ff3333;
          animation: blink 0.5s step-end infinite;
        }
        .typing-complete {
          border-right: none;
          animation: none;
        }
      `}</style>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', marginTop: '80px' }}>
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
          <video
            src={milhangjaSkill}
            style={{
              width: '800px',
              maxHeight: '450px',
              objectFit: 'contain',
              border: '1px solid rgba(255, 0, 0, 0.5)',
              boxShadow: '0 0 30px rgba(255, 0, 0, 0.3)',
            }}
            autoPlay
            playsInline
            onEnded={handleVideoEnd}
          />
        </div>

        {showText && (
          <div style={{
            textAlign: 'center',
            padding: '40px 60px',
            border: '1px solid #ff3333',
            boxShadow: '0 0 20px rgba(255, 0, 0, 0.2)',
            background: 'rgba(10, 0, 0, 0.9)',
            position: 'relative',
          }}>
            <div
              className={`typing-text ${typingComplete ? 'typing-complete' : ''}`}
              style={{ color: '#ff3333', fontFamily: "'Orbitron', sans-serif" }}
            >
              {displayedText}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}