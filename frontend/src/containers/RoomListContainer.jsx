// src/components/MainPage/RoomList.jsx
// import RoomListWrapper from "../components/common/RoomListWrapper";
// import RoomCard from "../components/MainPage/RoomCard";

// const RoomList = () => {
//     // 임시 방 데이터 //추후 실제 데이터 store 갖고와야함
//     const mockRooms = [
//       { id: 1, title: "초보자만-roomname", currUsers: 5, maxUsers: 8, isPrivate: true, status: 'WAITING' },
//       { id: 2, title: "던전레이드파티원모집", currUsers: 5, maxUsers: 8, isPrivate: false, status: 'WAITING' },
//       { id: 3, title: "초보자만", currUsers: 5, maxUsers: 8, isPrivate: true, status: 'WAITING' },
//       { id: 4, title: "초보자만", currUsers: 8, maxUsers: 8, isPrivate: false, status: 'FULL' },
//       { id: 5, title: "초보자만", currUsers: 5, maxUsers: 8, isPrivate: false, status: 'INGAME' },
//       { id: 6, title: "초보자만", currUsers: 5, maxUsers: 8, isPrivate: true, status: 'WAITING' },
    
//     ];

//     return (
//       <RoomListWrapper>
//         <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
//           {mockRooms.map((room) => (
//             <RoomCard key={room.id} room={room} />
//           ))}
//         </div>
//       </RoomListWrapper>
//     );
// }; 

// export default RoomList;


import { useState, useMemo, useCallback, memo } from 'react';
import RoomListWrapper from '../components/common/RoomListWrapper';
import RoomCardItem from '../components/common/RoomCardItem';
import StyledPagination from '../components/MainPage/Pagination';


const PAGE_SIZE = 6; // 한 페이지당 표시할 방 개수

// ============================================================
// 더미 데이터 (API 연동 전까지 사용)
// API 연동 시 이 부분을 API 호출로 대체해야 함. by 혜진.1.20.
// ============================================================
const MOCK_ROOMS = [
  { roomId: '21b39268-4cd4-4661-9923-ea32c8975dbb', title: '초보자만-roomname', currUsers: 5, maxUsers: 8, isPrivate: true, status: 'WAITING' },
  { roomId: '92ef8cef-94d9-4286-ade3-58e1745a6a4d', title: '던전레이드파티원모집', currUsers: 5, maxUsers: 8, isPrivate: false, status: 'WAITING' },
  { roomId: 'a1b2c3d4-1234-5678-9abc-def012345678', title: '고수들의 전쟁터', currUsers: 7, maxUsers: 8, isPrivate: true, status: 'WAITING' },
  { roomId: 'b2c3d4e5-2345-6789-abcd-ef0123456789', title: '신규 환영합니다', currUsers: 8, maxUsers: 8, isPrivate: false, status: 'FULL' },
  { roomId: 'c3d4e5f6-3456-789a-bcde-f01234567890', title: '즐겜하실분 구함', currUsers: 5, maxUsers: 8, isPrivate: false, status: 'INGAME' },
  { roomId: 'd4e5f6g7-4567-89ab-cdef-012345678901', title: '마피아 고수만', currUsers: 5, maxUsers: 8, isPrivate: true, status: 'WAITING' },
  { roomId: 'e5f6g7h8-5678-9abc-def0-123456789012', title: '새벽에 같이 해요', currUsers: 3, maxUsers: 8, isPrivate: false, status: 'WAITING' },
  { roomId: 'f6g7h8i9-6789-abcd-ef01-234567890123', title: '초보 가르쳐드림', currUsers: 2, maxUsers: 8, isPrivate: false, status: 'WAITING' },
  { roomId: 'g7h8i9j0-789a-bcde-f012-345678901234', title: '조용히 게임만', currUsers: 8, maxUsers: 8, isPrivate: true, status: 'FULL' },
  { roomId: 'h8i9j0k1-89ab-cdef-0123-456789012345', title: '외계인 토벌대', currUsers: 4, maxUsers: 8, isPrivate: false, status: 'WAITING' },
  { roomId: 'i9j0k1l2-9abc-def0-1234-567890123456', title: '우주선 수호대', currUsers: 5, maxUsers: 8, isPrivate: false, status: 'INGAME' },
  { roomId: 'j0k1l2m3-abcd-ef01-2345-678901234567', title: '실력자만 오세요', currUsers: 8, maxUsers: 8, isPrivate: true, status: 'FULL' },
  { roomId: 'k1l2m3n4-bcde-f012-3456-789012345678', title: '재미있게 합시다', currUsers: 1, maxUsers: 8, isPrivate: false, status: 'WAITING' },
];

// ============================================================
// 메모이제이션 (진행중) RoomCard 컴포넌트
// props가 변경되지 않으면 리렌더링하지 않음(최적화) by 혜진.1.20.
// ============================================================
const MemoizedRoomCard = memo(RoomCardItem);

/**
 * 방 목록 컨테이너 컴포넌트 jsdoc
 * 
 * @description
 * 메인 페이지의 방 목록을 관리하는 Container 컴포넌트
 * 페이지네이션 로직과 상태 관리를 담당
 * 
 * @optimization 최적화전략
 * 1. useMemo - pagedRooms 계산 메모이제이션
 *    → currentPage가 변경될 때만 slice 연산 수행
 *    
 * 2. useCallback - handlePageChange 함수 참조 안정화
 *    → StyledPagination의 불필요한 리렌더링 방지
 *    
 * 3. memo(RoomCardItem) - 개별 카드 리렌더링 최적화
 *    → 해당 방 데이터가 변경될 때만 리렌더링
 * 
 * @apiStructure (API 연동 시 참고)
 * GET /rooms/list?page={page}
 * Response: { content: Room[], totalPage: number, totalElements: number }
 */
const RoomListContainer = () => {

  const [currentPage, setCurrentPage] = useState(1);
  
  // TODO: API 연동 시 아래 상태 추가해야함 - 혜진.1.20.
  // const [rooms, setRooms] = useState([]);
  // const [totalPage, setTotalPage] = useState(0);
  // const [totalElements, setTotalElements] = useState(0);
  // const [isLoading, setIsLoading] = useState(false);

  // ============================================================
  // Memoized Values
  // ============================================================
  
  /**
   * 현재 페이지에 표시할 방 목록
   * 
   * @why useMemo?
   * - 다른 상태 변경으로 인한 리렌더링 시에도 slice 연산이 반복됨
   * - currentPage가 실제로 변경될 때만 계산하도록 최적화
   * - 실시간 게임에서 불필요한 연산은 프레임 드롭의 원인
   */
  const pagedRooms = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const endIndex = startIndex + PAGE_SIZE;
    return MOCK_ROOMS.slice(startIndex, endIndex);
  }, [currentPage]);

  /**
   * 전체 아이템 수 (API 연동 시 totalElements로 대체)
   */
  const totalElements = useMemo(() => MOCK_ROOMS.length, []);

  // ============================================================
  // Handlers
  // ============================================================
  
  /**
   * 페이지 변경 핸들러
   * 
   * @why useCallback?
   * - StyledPagination이 memo로 감싸져 있음
   * - onChange prop이 매번 새 함수면 memo 효과가 무력화됨
   * - 함수 참조를 안정화하여 자식 컴포넌트 리렌더링 방지
   * 
   * @param {number} page - 이동할 페이지 번호 (1-based)
   */
  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
    
    // TODO: API 연동 시 아래 코드 활성화
    // fetchRoomList(page);
  }, []);

  // TODO: API 연동 시 추가 - 여기에 말고 api/instance.js 및 hooks 참고 예정
  // const fetchRoomList = async (page) => {
  //   setIsLoading(true);
  //   try {
  //     const response = await axios.get(`/rooms/list?page=${page}`);
  //     const { content, totalPage, totalElements } = response.data;
  //     setRooms(content);
  //     setTotalPage(totalPage);
  //     setTotalElements(totalElements);
  //   } catch (error) {
  //     console.error('방 목록 조회 실패:', error);
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };

  // ============================================================
  // Render - 여기서부터 렌더 .
  // ============================================================
  return (
    <RoomListWrapper>
      {/* 방 카드 목록 */}
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        gap: '10px',
        minHeight: '400px' // 페이지 전환 시 레이아웃 시프트 방지
      }}>
        {pagedRooms.map((room) => (
          <MemoizedRoomCard
            key={room.roomId}
            roomId={room.roomId}
            title={room.title}
            currUsers={room.currUsers}
            maxUsers={room.maxUsers}
            isPrivate={room.isPrivate}
            status={room.status}
          />
        ))}
      </div>
      
      {/* 페이지네이션 */}
      <StyledPagination
        current={currentPage}
        total={totalElements}
        pageSize={PAGE_SIZE}
        onChange={handlePageChange}
      />
    </RoomListWrapper>
  );
};

export default RoomListContainer;
