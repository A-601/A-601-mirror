// src/containers/RoomListContainer.jsx
import { useState, useEffect, useCallback, memo } from 'react'
import RoomListWrapper from '../components/common/RoomListWrapper'
import RoomCardItem from '../components/common/RoomCardItem'
import StyledPagination from '../components/MainPage/Pagination'
import { mainManagers } from '../hooks/main/mainManager'

const PAGE_SIZE = 6
const MemoizedRoomCard = memo(RoomCardItem)

const RoomListContainer = ({
  searchKeyword = '',
  refreshKey = 0,
  onRoomsChange,

  onJoinPublic,
  onOpenPrivateJoin,
}) => {
  const [currentPage, setCurrentPage] = useState(1)

  const [rooms, setRooms] = useState([])
  const [totalPage, setTotalPage] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setCurrentPage(1)
  }, [searchKeyword])

  const fetchRooms = useCallback(
    async (page) => {
      setIsLoading(true)
      setError('')

      try {
        const keyword = String(searchKeyword ?? '').trim()
        const data = keyword
          ? await mainManagers.searchRoomList(keyword, page)
          : await mainManagers.getRoomList(page)

        const content = data?.content ?? []
        setRooms(content)
        onRoomsChange?.(content)

        setTotalPage(Number(data?.totalPage ?? 0))
        setTotalElements(Number(data?.totalElements ?? 0))
      } catch (err) {
        setRooms([])
        onRoomsChange?.([])
        setTotalPage(0)
        setTotalElements(0)
        setError(err?.message || '방 목록 조회 실패')
      } finally {
        setIsLoading(false)
      }
    },
    [searchKeyword, onRoomsChange]
  )

  useEffect(() => {
    fetchRooms(currentPage)
  }, [fetchRooms, currentPage, refreshKey])

  const handlePageChange = useCallback((page) => {
    setCurrentPage(page)
  }, [])

  const showEmpty = !isLoading && !error && totalElements === 0
  const isSearching = String(searchKeyword ?? '').trim().length > 0

  return (
    <RoomListWrapper>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minHeight: '400px' }}>
        {isLoading && (
          <div style={{ padding: '20px', textAlign: 'center' }}>방 목록을 불러오는 중입니다...</div>
        )}

        {!isLoading && error && (
          <div style={{ padding: '20px', textAlign: 'center' }}>{error}</div>
        )}

        {showEmpty && (
          <div style={{ padding: '20px', textAlign: 'center' }}>
            {isSearching ? '검색 결과가 없습니다.' : '현재 생성된 방이 없습니다.'}
          </div>
        )}

        {!isLoading &&
          !error &&
          rooms.map((room) => (
            <MemoizedRoomCard
              key={room.roomId}
              roomId={room.roomId}
              title={room.title}
              currUsers={room.currUsers}
              maxUsers={room.maxUsers}
              isPrivate={room.isPrivate}
              status={room.status}

              onJoinPublic={onJoinPublic}
              onOpenPrivateJoin={onOpenPrivateJoin}
            />
          ))}
      </div>

      {totalElements > 0 && (
        <StyledPagination
          current={currentPage}
          total={totalElements}
          pageSize={PAGE_SIZE}
          onChange={handlePageChange}
        />
      )}
    </RoomListWrapper>
  )
}

export default RoomListContainer
