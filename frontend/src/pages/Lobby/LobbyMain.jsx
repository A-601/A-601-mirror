import { useEffect, useMemo, useState } from 'react'

import LobbyContainer from '../../containers/LobbyContainer'
import LobbyStageBackground from '../../components/common/lobbyBackground'
import { useAppStore } from '../../store'
import { useSessionStorageValue } from '../../hooks/lobby/useSessionStorageValue'

// screen: 'lobby' | 'role' | 'morning'
export default function LobbyMain() {
  const isGameStarted = useAppStore((s) => s.isGameStarted)
  const myRole = useAppStore((s) => s.myRole)

  const forcedStage = useSessionStorageValue('stage', null)
  const forcedRole = useSessionStorageValue('role', null)

  const [screen, setScreen] = useState('lobby')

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
      forcedStage === 'night'
    ){
      setScreen(forcedStage)
    }
  }, [forcedStage])

  const stageBg = useMemo(() => (screen === 'morning' ? 'morning' : 'lobby'), [screen])

  return (
    <LobbyStageBackground stage={stageBg}>
      <LobbyContainer screen={screen} roleOverride={forcedRole} />
    </LobbyStageBackground>
  )
}
