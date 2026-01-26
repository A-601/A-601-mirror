// src/pages/.../LobbyMain.jsx (파일 경로는 그대로 두고 내용만 반영)
import { useEffect, useMemo, useState } from 'react'

import LobbyContainer from '../../containers/LobbyContainer'
import LobbyStageBackground from '../../components/common/lobbyBackground'
import { useAppStore } from '../../store'
import { useSessionStorageValue } from '../../hooks/lobby/useSessionStorageValue'
import { stopBgm } from '../../utils/bgm'

// screen: 'lobby' | 'role' | 'morning' | 'pirate' | 'ai' | 'night'
export default function LobbyMain() {
  const isGameStarted = useAppStore((s) => s.isGameStarted)
  const myRole = useAppStore((s) => s.myRole)

  const forcedStage = useSessionStorageValue('stage', null)
  const forcedRole = useSessionStorageValue('role', null)

  const [screen, setScreen] = useState('lobby')

  useEffect(() => {
    stopBgm()
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)

    const raf = requestAnimationFrame(() => {
      void document.body.offsetHeight
      window.scrollTo(0, 0)
    })

    return () => cancelAnimationFrame(raf)
  }, [])

  // 게임 시작 전엔 로비
  useEffect(() => {
    if (!isGameStarted) setScreen('lobby')
  }, [isGameStarted])

  // 게임 시작 시: 역할 화면 -> (개발용) 4초 후 morning 화면
  useEffect(() => {
    if (!isGameStarted) return
    if (myRole == null) return

    setScreen('role')
    const t = setTimeout(() => setScreen('morning'), 4000)
    return () => clearTimeout(t)
  }, [isGameStarted, myRole])

  // 콘솔 stage 강제 반영
  useEffect(() => {
    if (
      forcedStage === 'lobby' ||
      forcedStage === 'role' ||
      forcedStage === 'morning' ||
      forcedStage === 'pirate' ||
      forcedStage === 'ai' ||
      forcedStage === 'night' ||
      forcedStage === 'result' ||
      forcedStage === 'ending'
    ) {
      setScreen(forcedStage)
    }
  }, [forcedStage])

  const effectiveRole = forcedRole ?? myRole

  const bgStage = useMemo(() => {
    if (screen === 'morning') return 'morning'

    if (screen === 'night') {
      if (effectiveRole === 'ALIEN') return 'night_alien'
      if (effectiveRole === 'HUMAN') return 'night_human'
      if (effectiveRole === 'SYSTEM_ENGINEER') return 'night_system'
      if (effectiveRole === 'VIDEO_ENGINEER') return 'night_camera'
      return 'night_human' 
    }

    return 'lobby'
  }, [screen, effectiveRole])

  return (
    <LobbyStageBackground stage={bgStage}>
      <LobbyContainer screen={screen} roleOverride={forcedRole} />
    </LobbyStageBackground>
  )
}
