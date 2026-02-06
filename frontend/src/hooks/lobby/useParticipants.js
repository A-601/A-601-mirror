import { useMemo } from 'react'
import { useAppStore } from '../../store'

const getRandomColor = (userId) => {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F']
  const index = userId ? userId.charCodeAt(0) % colors.length : 0
  return colors[index]
}

export function useParticipants() {
  const userList = useAppStore((s) => s.userList)
  const myUserId = useAppStore((s) => s.myUserId)
  const roomInfo = useAppStore((s) => s.roomInfo)

  const participants = useMemo(
    () =>
      (userList || []).map((user) => ({
        id: user.userId,
        nickname: user.nickName,
        isLocal: user.userId === myUserId,
        isReady: user.isReady,
        status: user.status,
        color: getRandomColor(user.userId),
      })),
    [userList, myUserId]
  )

  return { participants, myUserId, roomInfo }
}
