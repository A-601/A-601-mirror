// src/pages/.../LobbyMain.jsx
import { useEffect, useMemo } from 'react'

import LobbyContainer from '../../containers/LobbyContainer'
import LobbyStageBackground from '../../components/common/lobbyBackground'
import { useAppStore } from '../../store'
import { stopBgm } from '../../utils/bgm'

export default function LobbyMain() {
  const currentStage = useAppStore((s) => s.currentStage) // 'lobby'|'role'|'morning'|'night'|'ai'|'pirate'|'result'|'ending'
  const myRole = useAppStore((s) => s.myRole)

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

  const bgStage = useMemo(() => {
    if (currentStage === 'morning') return 'morning'

    if (currentStage === 'night') {
      if (myRole === 'ALIEN') return 'night_alien'
      if (myRole === 'HUMAN') return 'night_human'
      if (myRole === 'SYSTEM_ENGINEER') return 'night_system'
      if (myRole === 'VIDEO_ENGINEER') return 'night_camera'
      return 'night_human'
    }

    return 'lobby'
  }, [currentStage, myRole])

  return (
    <LobbyStageBackground stage={bgStage}>
      <LobbyContainer />
    </LobbyStageBackground>
  )
}
