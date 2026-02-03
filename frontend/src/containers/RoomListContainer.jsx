// src/containers/RoomListContainer.jsx
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import RoomCardItem from "../components/common/RoomCardItem";
import StyledPagination from "../components/MainPage/Pagination";
import { mainManagers } from "../hooks/main/mainManager";

const PAGE_SIZE = 6;
const MemoizedRoomCard = memo(RoomCardItem);

const EmptyState = memo(function EmptyState({ text }) {
  return (
    <div style={{ padding: '40px 20px', textAlign: 'center', color: '#ffffff', opacity: 0.85, fontSize: '18px' }}>
      {text}
    </div>
  );
});

const RoomListContainer = ({
  searchKeyword = "",
  refreshKey = 0,
  onRoomsChange,
  onJoinPublic,
  onOpenPrivateJoin,
}) => {
  const [currentPage, setCurrentPage] = useState(1);

  const [rooms, setRooms] = useState([]);
  const [totalPage, setTotalPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const keywordTrimmed = useMemo(
    () => String(searchKeyword ?? "").trim(),
    [searchKeyword],
  );
  const isSearching = keywordTrimmed.length > 0;

  useEffect(() => {
    setCurrentPage(1);
  }, [keywordTrimmed]);

  const fetchRooms = useCallback(
    async (page) => {
      setIsLoading(true);
      setError("");

      try {
        const data = isSearching
          ? await mainManagers.searchRoomList(keywordTrimmed, page)
          : await mainManagers.getRoomList(page);

        const content = Array.isArray(data?.content) ? data.content : [];
        setRooms(content);
        onRoomsChange?.(content);

        setTotalPage(Number(data?.totalPage ?? 0));
        setTotalElements(Number(data?.totalElements ?? content.length ?? 0));
      } catch (err) {
        setRooms([]);
        onRoomsChange?.([]);
        setTotalPage(0);
        setTotalElements(0);
        setError(err?.message || "방 목록 조회 실패");
      } finally {
        setIsLoading(false);
      }
    },
    [isSearching, keywordTrimmed, onRoomsChange],
  );

  useEffect(() => {
    fetchRooms(currentPage);
  }, [fetchRooms, currentPage, refreshKey]);

  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  const showEmpty = !isLoading && !error && rooms.length === 0;

  const emptyText = isSearching ? "검색되는 방이 없습니다." : "방이 없습니다.";

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* 섹터 리스트 */}
      <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '10px' }}>
        {isLoading && (
          <div style={{ padding: '20px', textAlign: 'center', color: 'rgba(255, 255, 255, 0.7)' }}>
            방 목록을 불러오는 중입니다...
          </div>
        )}

        {!isLoading && error && (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--color-red)' }}>{error}</div>
        )}

        {showEmpty && <EmptyState text={emptyText} />}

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

      {/* 페이지네이션 */}
      {!isLoading && !error && rooms.length > 0 && totalElements > 0 && (
        <div style={{ marginTop: '20px' }}>
          <StyledPagination
            current={currentPage}
            total={totalElements}
            pageSize={PAGE_SIZE}
            onChange={handlePageChange}
          />
        </div>
      )}
    </div>
  );
};

export default RoomListContainer;
