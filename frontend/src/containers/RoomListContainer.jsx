// src/components/MainPage/RoomList.jsx
import RoomListWrapper from "../components/common/RoomListWrapper";
import RoomCard from "../components/MainPage/RoomCard";

const RoomList = () => {
    // 임시 방 데이터
    const mockRooms = [
      { id: 1, title: "초보자만-roomname", currUsers: 5, maxUsers: 8, isPrivate: true, status: 'WAITING' },
      { id: 2, title: "던전레이드파티원모집", currUsers: 5, maxUsers: 8, isPrivate: false, status: 'WAITING' },
      { id: 3, title: "초보자만", currUsers: 5, maxUsers: 8, isPrivate: true, status: 'WAITING' },
      { id: 4, title: "초보자만", currUsers: 8, maxUsers: 8, isPrivate: false, status: 'FULL' },
      { id: 5, title: "초보자만", currUsers: 5, maxUsers: 8, isPrivate: false, status: 'INGAME' },
      { id: 6, title: "초보자만", currUsers: 5, maxUsers: 8, isPrivate: true, status: 'WAITING' },
    
    ];

    return (
      <RoomListWrapper>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {mockRooms.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      </RoomListWrapper>
    );
}; 

export default RoomList;
