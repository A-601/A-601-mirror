// src/pages/Main/GameMain.jsx
import { useState, useCallback, useMemo, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { message } from 'antd'

import RoomListContainer from '../../containers/RoomListContainer'
import SearchInput from '../../components/MainPage/Input'
import CreateRoomBtn from '../../components/MainPage/CreateRoomBtn'
import QuickStartBtn from '../../components/MainPage/QuickStartBtn'
import PrimeBtn from '../../components/common/PrimeBtn'

import CreateRoomModal from '../../components/modal/createRoomModal'
import RuleModal from '../../components/modal/ruleModal'
import JoinRoomModal from '../../components/modal/joinRoomModal'

import MainBackground from '../../components/common/mainBackground'

import { mainManagers } from '../../hooks/main/mainManager'
import { useRoomStore } from '../../store'

import { switchToMainBgm } from '../../utils/bgm'

export default function GameMain() {
  const navigate = useNavigate()
  const location = useLocation()

  const [searchKeyword, setSearchKeyword] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false)
  const [isRuleOpen, setIsRuleOpen] = useState(false)

  const [roomsSnapshot, setRoomsSnapshot] = useState([])

  const setJoinInfo = useRoomStore((s) => s.setJoinInfo)

  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false)
  const [joinTarget, setJoinTarget] = useState({ roomId: '', title: '' })

  // 메인 진입 시 BGM을 mainBgm으로 전환 (라우트 이동해도 계속 재생)
  useEffect(() => {
    switchToMainBgm()
  }, [])

  useEffect(() => {
    if (location.pathname === '/main') {
      setRefreshKey((v) => v + 1)
    }
  }, [location.pathname])

  const handleSearch = useCallback((keyword) => {
    setSearchKeyword(keyword)
  }, [])

  const handleRoomCreated = useCallback(() => {
    setIsCreateRoomOpen(false)
    setRefreshKey((v) => v + 1)
  }, [])

  // ✅ 추가: 갱신 버튼 핸들러
  const handleRefresh = useCallback(() => {
    setRefreshKey((v) => v + 1)
  }, [])

  const joinableRooms = useMemo(() => {
    const list = Array.isArray(roomsSnapshot) ? roomsSnapshot : []
    return list.filter((r) => {
      const isPrivate = Boolean(r?.isPrivate)
      const curr = Number(r?.currUsers ?? 0)
      const max = Number(r?.maxUsers ?? 0)
      const status = String(r?.status ?? 'WAITING')

      if (isPrivate) return false
      if (status !== 'WAITING') return false
      if (Number.isFinite(curr) && Number.isFinite(max) && max > 0 && curr >= max) return false
      if (!r?.roomId) return false
      return true
    })
  }, [roomsSnapshot])

  const doJoinFlow = useCallback(
    async (roomId, password = '') => {
      if (!roomId) {
        message.error('roomId가 없습니다.')
        return
      }

      try {
        const check = await mainManagers.checkCanJoin(roomId)
        if (!check?.canJoin) {
          message.warning('현재 참가할 수 없는 방입니다.')
          return
        }

        const res = await mainManagers.joinRoom({ roomId, password })
        if (res?.message && res.message !== '참가 성공') {
          message.warning(res?.message || '참가할 수 없습니다.')
          return
        }

        setJoinInfo({
          roomId: res?.roomId ?? roomId,
          liveKitUrl: res?.liveKitUrl ?? '',
          token: res?.token ?? '',
        })

        navigate(`/lobby/${res?.roomId ?? roomId}`)
      } catch (err) {
        message.error(err?.message || '방 참가 실패')
      }
    },
    [navigate, setJoinInfo]
  )

  const handleJoinPublic = useCallback(async (roomId) => {
    await doJoinFlow(roomId, '')
  }, [doJoinFlow])

  const handleOpenPrivateJoin = useCallback(({ roomId, title }) => {
    if (!roomId) return message.error('roomId가 없습니다.')
    setJoinTarget({ roomId, title: String(title ?? '') })
    setIsJoinModalOpen(true)
  }, [])

  const handleSubmitPrivateJoin = useCallback(async ({ pin }) => {
    const rid = joinTarget?.roomId
    const password = String(pin ?? '').trim()

    if (!rid) {
      message.error('roomId가 없습니다.')
      return
    }
    if (!password) {
      message.warning('PIN을 입력해주세요.')
      return
    }

    setIsJoinModalOpen(false)
    await doJoinFlow(rid, password)
  }, [joinTarget, doJoinFlow])

  const handleQuickStart = useCallback(async () => {
    if (!joinableRooms.length) {
      message.info('현재 빠른 참가 가능한 공개 방이 없습니다.')
      return
    }
    const idx = Math.floor(Math.random() * joinableRooms.length)
    const picked = joinableRooms[idx]
    await doJoinFlow(picked?.roomId, '')
  }, [joinableRooms, doJoinFlow])

  return (
    <MainBackground>
      <div className="w-full h-full flex flex-col items-center justify-center">
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, padding: '16px 0' }}>
          <SearchInput onSearch={handleSearch} />

          <QuickStartBtn label="빠른참가하기" color="#870D0F" onClick={handleQuickStart} />
          <CreateRoomBtn label="방 생성하기" color="#870D0F" onClick={() => setIsCreateRoomOpen(true)} />
          <PrimeBtn label="룰" color="#870D0F" onClick={() => setIsRuleOpen(true)} />
          {/* 수정: 갱신 버튼은 refreshKey 트리거 */}
          <PrimeBtn label="⟳" color="#870D0F" onClick={handleRefresh} />
        </div>

        <RoomListContainer
          searchKeyword={searchKeyword}
          refreshKey={refreshKey}
          onRoomsChange={setRoomsSnapshot}
          onJoinPublic={handleJoinPublic}
          onOpenPrivateJoin={handleOpenPrivateJoin}
        />

        <CreateRoomModal
          isOpen={isCreateRoomOpen}
          onClose={() => setIsCreateRoomOpen(false)}
          onCreated={handleRoomCreated}
        />

        <RuleModal isOpen={isRuleOpen} onClose={() => setIsRuleOpen(false)} />

        <JoinRoomModal
          isOpen={isJoinModalOpen}
          onClose={() => setIsJoinModalOpen(false)}
          onSubmit={handleSubmitPrivateJoin}
          roomTitle={joinTarget?.title}
        />
      </div>
    </MainBackground>
  )
}
