// src/components/InGame/ending.jsx
import { useMemo } from 'react'
import { useAppStore } from '../../store'

export default function Ending() {
  const winnerTeam = useAppStore((s) => s.gameOverWinnerTeam)
  const gameOverUserList = useAppStore((s) => s.gameOverUserList)

  const panelClass = `
    w-[700px] h-[500px]
    border border-[#ff0000]
    shadow-[inset_0_0_25px_10px_rgba(255,0,0,0.25)]
    flex flex-col items-center justify-center
    gap-6
    relative
    overflow-hidden
  `

  const winnerText = useMemo(() => {
    if (winnerTeam === 'ALIEN') return '외계인이 승리했습니다.'
    if (winnerTeam === 'HUMAN') return '인간이 승리했습니다.'
    return `${String(winnerTeam ?? '알 수 없음')} 팀이 승리했습니다.`
  }, [winnerTeam])

  return (
    <div className="flex flex-col items-center gap-6">
      <div className={panelClass}>
        {/* 승리 텍스트 */}
        <div className="text-white text-[22px] font-semibold tracking-wide">{winnerText}</div>

        {/* 유저 리스트 */}
        <div className="w-full px-8 flex flex-col gap-2">
          {Array.isArray(gameOverUserList) && gameOverUserList.length > 0 ? (
            gameOverUserList.map((u, idx) => {
              const id = u?.userId != null ? String(u.userId) : ''
              const name = String(u?.nickName ?? u?.nickname ?? '').trim()
              const team = String(u?.team ?? u?.role ?? '').trim()

              return (
                <div
                  key={`${id || 'u'}-${idx}`}
                  className="w-full flex items-center justify-between text-white/90 text-[16px] border-b border-white/10 py-1"
                >
                  <span className="opacity-90">{name || (id ? `Player${id}` : `Player${idx + 1}`)}</span>
                  <span className="opacity-60">{team}</span>
                </div>
              )
            })
          ) : (
            <div className="text-white/60 text-[16px]">유저 정보가 없습니다.</div>
          )}
        </div>
      </div>
    </div>
  )
}
