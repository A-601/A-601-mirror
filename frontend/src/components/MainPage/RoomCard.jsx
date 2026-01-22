// src/components/MainPage/RoomCard.jsx
import RoomCardItem from "../common/RoomCardItem";

/**
 * 개별 방 카드 컴포넌트 (데이터 전달)
 */
const RoomCard = ({ room }) => {
    return (
      <RoomCardItem 
        title={room?.title || "방 제목"}
        currUsers={room?.currUsers || 5}
        maxUsers={room?.maxUsers || 8}
        isPrivate={room?.isPrivate || false}
        status={room?.status || 'WAITING'}
      />
    );
}; 

export default RoomCard;