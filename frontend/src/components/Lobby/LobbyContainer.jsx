// // src/containers/LobbyContainer.jsx
// import { useState, useCallback, useEffect } from 'react';
// import { useNavigate, useParams } from 'react-router-dom';
// import { MessageCircle } from 'lucide-react';
// import LobbyHeader from '../components/Lobby/LobbyHeader';
// import VideoGrid from '../components/Lobby/VideoGrid';
// import ChatPanel from '../components/Lobby/ChatPanel';
// import ControlBar from '../components/Lobby/ControlBar';

// // ============================================================
// // 더미 데이터 (API 연동 전까지 사용)
// // ============================================================
// const DUMMY_PARTICIPANTS = [
//   { id: '1', nickname: 'Player1', isLocal: true, isMicOn: false, isCamOn: false, color: '#FF6B6B' },
//   { id: '2', nickname: 'Player2', isLocal: false, isMicOn: true, isCamOn: false, color: '#4ECDC4' },
//   { id: '3', nickname: 'Player3', isLocal: false, isMicOn: true, isCamOn: false, color: '#45B7D1' },
//   { id: '4', nickname: 'Player4', isLocal: false, isMicOn: true, isCamOn: false, color: '#96CEB4' },
//   { id: '5', nickname: 'Player5', isLocal: false, isMicOn: true, isCamOn: false, color: '#FFEAA7' },
//   { id: '6', nickname: 'Player6', isLocal: false, isMicOn: true, isCamOn: false, color: '#DDA0DD' },
// ];

// const DUMMY_MESSAGES = [
//   { id: '1', userId: '1', nickname: '플레이어1', message: '안녕하세요!', color: '#FF6B6B' },
//   { id: '2', userId: '2', nickname: '플레이어2', message: '반갑습니다~', color: '#4ECDC4' },
//   { id: '3', userId: '3', nickname: '플레이어3', message: '게임 시작할까요?', color: '#45B7D1' },
//   { id: '4', userId: '4', nickname: '플레이어4', message: '준비됐습니다', color: '#96CEB4' },
//   { id: '5', userId: '5', nickname: '플레이어5', message: 'ㄱㄱ', color: '#FFEAA7' },
// ];

// /**
//  * 로비 컨테이너 컴포넌트
//  * 
//  * @description
//  * 로비 페이지의 상태 관리 및 레이아웃을 담당
//  * - 참가자 관리
//  * - 채팅 관리
//  * - Ready 상태 관리
//  * - WebSocket/LiveKit 연결 (TODO)
//  * 
//  * @apiEndpoints
//  * - GET /rooms/check/{roomId} - 방 참여 가능 여부
//  * - POST /room/join/{roomId} - 방 참가 (LiveKit 토큰 발급)
//  * - GET /rooms/info/{roomId} - 방 정보 조회
//  */
// const LobbyContainer = () => {
//   const navigate = useNavigate();
//   const { roomId } = useParams();

//   // ============================================================
//   // State
//   // ============================================================
//   const [roomInfo, setRoomInfo] = useState({
//     title: '기묘한 우주선',
//     maxUsers: 6,
//     isPrivate: false,
//   });
//   const [participants, setParticipants] = useState(DUMMY_PARTICIPANTS);
//   const [messages, setMessages] = useState(DUMMY_MESSAGES);
//   const [selectedUserId, setSelectedUserId] = useState(null);
//   const [isChatOpen, setIsChatOpen] = useState(true);
//   const [isReady, setIsReady] = useState(false);
  
//   // 현재 사용자 정보 (TODO: 실제 로그인 정보로 대체)
//   const currentUserId = '1';
//   const isHost = true; // TODO: 실제 방장 여부 확인

//   // ============================================================
//   // API 연동 (TODO)
//   // ============================================================
  
//   // useEffect(() => {
//   //   // 방 정보 조회
//   //   const fetchRoomInfo = async () => {
//   //     const response = await axios.get(`/rooms/info/${roomId}`);
//   //     setRoomInfo(response.data);
//   //   };
//   //   fetchRoomInfo();
//   // }, [roomId]);

//   // useEffect(() => {
//   //   // WebSocket 연결
//   //   // LiveKit 연결
//   // }, []);

//   // ============================================================
//   // Handlers
//   // ============================================================

//   /**
//    * 유저 선택 핸들러
//    */
//   const handleSelectUser = useCallback((userId) => {
//     setSelectedUserId(userId);
//   }, []);

//   /**
//    * 채팅 패널 토글
//    */
//   const handleToggleChat = useCallback(() => {
//     setIsChatOpen((prev) => !prev);
//   }, []);

//   /**
//    * 메시지 전송 핸들러
//    */
//   const handleSendMessage = useCallback((message) => {
//     const newMessage = {
//       id: Date.now().toString(),
//       userId: currentUserId,
//       nickname: '나',
//       message,
//       color: '#FF6B6B',
//     };
//     setMessages((prev) => [...prev, newMessage]);
    
//     // TODO: WebSocket으로 메시지 전송
//     // stompClient.send('/app/chat', {}, JSON.stringify(newMessage));
//   }, [currentUserId]);

//   /**
//    * 최대 인원 토글 (방장 전용)
//    */
//   const handleToggleMaxUsers = useCallback(() => {
//     setRoomInfo((prev) => ({
//       ...prev,
//       maxUsers: prev.maxUsers === 6 ? 8 : 6,
//     }));
    
//     // TODO: API로 방 설정 변경
//     // axios.patch('/rooms', { maxUsers: newMaxUsers });
//   }, []);

//   /**
//    * 기기 세팅 핸들러
//    */
//   const handleDeviceSetting = useCallback(() => {
//     // TODO: 기기 세팅 모달 열기
//     console.log('기기 세팅 클릭');
//   }, []);

//   /**
//    * 방 세팅 핸들러 (방장 전용)
//    */
//   const handleRoomSetting = useCallback(() => {
//     // TODO: 방 세팅 모달 열기
//     console.log('방 세팅 클릭');
//   }, []);

//   /**
//    * Ready 토글 핸들러
//    */
//   const handleReadyToggle = useCallback(() => {
//     setIsReady((prev) => !prev);
    
//     // TODO: WebSocket으로 Ready 상태 전송
//     // PUB /app/room/ready/{roomId}
//   }, []);

//   /**
//    * 게임 시작 핸들러 (방장 전용)
//    */
//   const handleStartGame = useCallback(() => {
//     // TODO: 게임 시작 API 호출
//     // PUB /app/rooms/start/{roomId}
//     console.log('게임 시작');
//     navigate('/game');
//   }, [navigate]);

//   /**
//    * 나가기 핸들러
//    */
//   const handleLeave = useCallback(() => {
//     // TODO: 방 나가기 API 호출
//     // PUB /app/room/leave/{roomId}
//     navigate('/main');
//   }, [navigate]);

//   // ============================================================
//   // Computed Values
//   // ============================================================
  
//   /**
//    * 모든 참가자 Ready 여부
//    */
//   const allReady = participants
//     .filter((p) => !p.isLocal)
//     .every((p) => p.isReady);

//   // ============================================================
//   // Render
//   // ============================================================
//   return (
//     <div
//       style={{
//         width: '100%',
//         minHeight: '100vh',
//         background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a1a 50%, #0a0a0f 100%)',
//         padding: 16,
//       }}
//     >
//       {/* 헤더 */}
//       <LobbyHeader
//         title={roomInfo.title}
//         currentUsers={participants.length}
//         maxUsers={roomInfo.maxUsers}
//         isHost={isHost}
//         onToggleMaxUsers={handleToggleMaxUsers}
//       />

//       {/* 메인 콘텐츠 */}
//       <div style={{ display: 'flex', gap: 16, height: 'calc(100vh - 180px)' }}>
//         {/* 비디오 그리드 + 컨트롤 */}
//         <div
//           style={{
//             flex: 1,
//             display: 'flex',
//             flexDirection: 'column',
//             gap: 16,
//             transition: 'all 0.3s ease',
//           }}
//         >
//           <VideoGrid
//             participants={participants.slice(0, roomInfo.maxUsers)}
//             maxPlayers={roomInfo.maxUsers}
//             selectedUserId={selectedUserId}
//             onSelectUser={handleSelectUser}
//           />

//           <ControlBar
//             isHost={isHost}
//             isReady={isReady}
//             allReady={allReady}
//             onDeviceSetting={handleDeviceSetting}
//             onRoomSetting={handleRoomSetting}
//             onReadyToggle={handleReadyToggle}
//             onStartGame={handleStartGame}
//             onLeave={handleLeave}
//           />
//         </div>

//         {/* 채팅 패널 */}
//         <ChatPanel
//           messages={messages}
//           isOpen={isChatOpen}
//           onClose={handleToggleChat}
//           onSendMessage={handleSendMessage}
//           currentUserId={currentUserId}
//         />
//       </div>

//       {/* 채팅 열기 버튼 (채팅창이 닫혀있을 때만) */}
//       {!isChatOpen && (
//         <button
//           onClick={handleToggleChat}
//           style={{
//             position: 'fixed',
//             right: 24,
//             bottom: 24,
//             width: 56,
//             height: 56,
//             borderRadius: '50%',
//             background: '#FF0000',
//             border: 'none',
//             boxShadow: '0 4px 12px rgba(255, 0, 0, 0.5)',
//             cursor: 'pointer',
//             display: 'flex',
//             alignItems: 'center',
//             justifyContent: 'center',
//             transition: 'all 0.2s ease',
//           }}
//         >
//           <MessageCircle size={24} color="#fff" />
//         </button>
//       )}
//     </div>
//   );
// };

// export default LobbyContainer;
