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
// src/containers/LobbyContainer.jsx
import { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { LiveKitRoom, useRoomContext } from '@livekit/components-react';
import '@livekit/components-styles';

import LobbyHeader from '../components/Lobby/LobbyHeader';
import LobbyVideoGrid from '../components/Lobby/VideoGrid';
import ChatPanel from '../components/Lobby/ChatPanel';
import ControlBar from '../components/Lobby/ControlBar';
import EditRoomModal from '../components/modal/editRoomModal';

// 🆕 Store & Service 연결
import { useAppStore } from '../store/useAppStore';
import { socketService } from '../api/services/socket.service';
import { lobbyService } from '../api/services/lobby.service';

/**
 * 로비 컨테이너 컴포넌트
 */
const LobbyContainer = () => {
  const navigate = useNavigate();
  const { roomId } = useParams();


  const roomInfo = useAppStore((state) => state.roomInfo);
  const userList = useAppStore((state) => state.userList);
  const myUserId = useAppStore((state) => state.myUserId);
  const messages = useAppStore((state) => state.messages);
  const isGameStarted = useAppStore((state) => state.isGameStarted);
  const myRole = useAppStore((state) => state.myRole);
  const resetLobby = useAppStore((state) => state.resetLobby);
  const setMyUserId = useAppStore((state) => state.setMyUserId);

 
  // Local State (UI 관련)
  
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(true);

 
  // 내가 방장인지?
  const isHost = roomInfo.hostId === myUserId;
  
  // 내 정보 찾기
  const myInfo = userList.find((u) => u.userId === myUserId);
  const isReady = myInfo?.isReady || false;
  
  // 모든 참가자 Ready 여부 (방장 제외)
  const allReady = roomInfo.status === 'ALLREADY';

  // 참가자 목록을 VideoGrid 형식으로 변환
  const participants = userList.map((user) => ({
    id: user.userId,
    nickname: user.nickName,
    isLocal: user.userId === myUserId,
    isReady: user.isReady,
    status: user.status,  // CONNECTED | CONNECTING
    color: getRandomColor(user.userId),
  }));

  // ============================================================
  // 🆕 초기 설정 (웹소켓 구독)
  // ============================================================
  useEffect(() => {
    // sessionStorage에서 userId 가져오기
    const userId = sessionStorage.getItem('userId');
    if (userId) {
      setMyUserId(userId);
    }

    // 이미 소켓 연결되어 있으면 구독 설정
    if (socketService.isConnected && roomId) {
      lobbyService.enterLobby(roomId, userId);
    }

    // 컴포넌트 언마운트 시 정리 (선택적)
    return () => {
      // 페이지 이탈 시 자동 정리는 하지 않음
      // (브라우저 뒤로가기 등에서 연결 유지 필요할 수 있음)
    };
  }, [roomId, setMyUserId]);

  // ============================================================
  // 🆕 게임 시작 감지
  // ============================================================
  useEffect(() => {
    if (isGameStarted) {
      console.log('🎮 게임 시작! 역할:', myRole);
      navigate('/game');
    }
  }, [isGameStarted, myRole, navigate]);
import { useRoomStore } from '../store';
import { lobbyManager } from '../hooks/lobby/lobbyManager';

// ⭐ RoomContent 컴포넌트 (LiveKitRoom 내부)
const RoomContent = ({
  roomInfo,
  selectedUserId,
  onSelectUser,
  isChatOpen,
  onToggleChat,
  currentUserId,
  isHost,
  isReady,
  onDeviceSetting,
  onRoomSetting,
  onReadyToggle,
  onStartGame,
  onLeave,
  isEditRoomModalOpen,
  onCloseEditRoomModal,
  onSubmitEditRoom,
}) => {
  const room = useRoomContext();
  const [messages, setMessages] = useState([]);

  // Data Channel 이벤트 구독
  useEffect(() => {
    if (!room) {
      console.log('❌ Room이 없음');
      return;
    }

    console.log('✅ Room 연결됨, 이벤트 리스너 등록');

    const decoder = new TextDecoder();

    const handleDataReceived = (payload, participant) => {
      console.log('🎉🎉🎉 DATA RECEIVED!!!');
      try {
        let textData;
        if (payload instanceof Uint8Array) {
          textData = decoder.decode(payload);
        } else if (typeof payload === 'string') {
          textData = payload;
        } else {
          console.error('❌ 알 수 없는 payload 타입:', typeof payload);
          return;
        }

        const message = JSON.parse(textData);
        console.log('📩 파싱된 메시지:', message);

  /**
   * 유저 선택 핸들러
   */
  const handleSelectUser = useCallback((userId) => {
    setSelectedUserId(userId);
  }, []);

  /**
   * 채팅 패널 토글
   */
  const handleToggleChat = useCallback(() => {
    setIsChatOpen((prev) => !prev);
  }, []);

  /**
   * 메시지 전송 핸들러
   */
  const handleSendMessage = useCallback((message) => {
    // TODO: LiveKit Data Channel로 메시지 전송
    console.log('메시지 전송:', message);
  }, []);

  /**
   * 최대 인원 토글 (방장 전용)
   */
  const handleToggleMaxUsers = useCallback(() => {
    // TODO: API로 방 설정 변경
    console.log('인원 변경 클릭');
  }, []);

  /**
   * 기기 세팅 핸들러
   */
  const handleDeviceSetting = useCallback(() => {
    console.log('기기 세팅 클릭');
    // TODO: 기기 세팅 모달 열기
  }, []);

  /**
   * 방 세팅 핸들러 (방장 전용)
   */
  const handleRoomSetting = useCallback(() => {
    console.log('방 세팅 클릭');
    // TODO: 방 세팅 모달 열기
  }, []);

  /**
   * 🆕 Ready 토글 핸들러
   */
  const handleReadyToggle = useCallback(() => {
    console.log('✋ 준비 버튼 클릭');
    lobbyService.toggleReady(roomId);
  }, [roomId]);

  /**
   * 🆕 게임 시작 핸들러 (방장 전용)
   */
  const handleStartGame = useCallback(() => {
    if (!allReady) {
      console.log('⚠️ 모든 플레이어가 준비해야 시작 가능');
      return;
    }
    console.log('🎮 게임 시작 요청');
    lobbyService.startGame(roomId);
  }, [roomId, allReady]);

  /**
   * 🆕 나가기 핸들러
   */
  const handleLeave = useCallback(() => {
    console.log('🚶 나가기 클릭');
    
    // 1. 서버에 나가기 알림 + 소켓 연결 해제
    lobbyService.leaveRoom(roomId);
    
    // 2. Store 초기화
    resetLobby();
    
    // 3. 메인 페이지로 이동
    navigate('/main');
  }, [roomId, resetLobby, navigate]);
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString() + Math.random(),
            userId: participant?.identity || 'unknown',
            nickname: participant?.identity || '익명',
            message: message.text,
            color: message.color || '#FF6B6B',
          },
        ]);
      } catch (error) {
        console.error('❌ 메시지 처리 실패:', error);
      }
    };

    room.on('dataReceived', handleDataReceived);

   

    return () => {
      console.log('🧹 이벤트 리스너 해제');
      room.off('dataReceived', handleDataReceived);
    };
  }, [room]);

  // 메시지 전송
  const handleSendMessage = useCallback(
    (text) => {
      if (!room) return;

      const messageData = {
        text,
        color: '#FF6B6B',
        timestamp: Date.now(),
      };

      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(JSON.stringify(messageData));

        room.localParticipant.publishData(data, {
          reliable: true,
        });

        console.log('📤 메시지 전송:', messageData);

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            userId: currentUserId,
            nickname: '나',
            message: text,
            color: '#FF6B6B',
          },
        ]);
      } catch (error) {
        console.error('❌ 메시지 전송 실패:', error);
      }
    },
    [room, currentUserId]
  );

  return (
    <>
      <LobbyHeader
        title={roomInfo.title || '로비'}
        currentUsers={roomInfo.currentUsers}
        maxUsers={roomInfo.maxUsers}
        isHost={isHost}
      />

      <div style={{ display: 'flex', gap: 16, height: 'calc(100vh - 180px)' }}>
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            transition: 'all 0.3s ease',
          }}
        >
          <VideoGrid
            participants={participants}
            maxPlayers={roomInfo.maxUsers}
            selectedUserId={selectedUserId}
            onSelectUser={onSelectUser}
          />

          <ControlBar
            isHost={isHost}
            isReady={isReady}
            allReady={false}
            onDeviceSetting={onDeviceSetting}
            onRoomSetting={onRoomSetting}
            onReadyToggle={onReadyToggle}
            onStartGame={onStartGame}
            onLeave={onLeave}
          />
        </div>

        <ChatPanel
          messages={messages}
          isOpen={isChatOpen}
          onClose={onToggleChat}
          onSendMessage={handleSendMessage}
          currentUserId={myUserId}
        />
      </div>

      {/* 채팅 열기 버튼 */}
      {!isChatOpen && (
        <button
          onClick={onToggleChat}
          style={{
            position: 'fixed',
            right: 24,
            bottom: 24,
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: '#FF0000',
            border: 'none',
            boxShadow: '0 4px 12px rgba(255, 0, 0, 0.5)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease',
          }}
        >
          <MessageCircle size={24} color="#fff" />
        </button>
      )}

      <EditRoomModal
        isOpen={isEditRoomModalOpen}
        onClose={onCloseEditRoomModal}
        onSubmit={onSubmitEditRoom}
        currentTitle={roomInfo.title}
      />
    </>
  );
};

// ⭐ 메인 LobbyContainer 컴포넌트
const LobbyContainer = () => {
  const navigate = useNavigate();
  const roomId = useRoomStore((state) => state.roomId);
  const { liveKitUrl, token, clearJoinInfo } = useRoomStore();

  const serverUrl = useMemo(() => {
    if (!liveKitUrl) return null;
    const url = liveKitUrl.replace(/^ws:\/\//, 'http://').replace(/^wss:\/\//, 'https://');
    console.log('🔗 LiveKit Server URL:', url);
    return url;
  }, [liveKitUrl]);

  const [roomInfo, setRoomInfo] = useState({
    title: '기묘한 우주선',
    maxUsers: 6,
    isPrivate: false,
    pin: '',
  });

  const [selectedUserId, setSelectedUserId] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false);

  const currentUserId = sessionStorage.getItem('user_id') || 'unknown';
  const isHost = true;

  // 방 정보 조회
  useEffect(() => {
    if (!roomId) return;

    const fetchRoom = async () => {
      try {
        const info = await lobbyManager.fetchRoomInfo();
        setRoomInfo(info);
      } catch (err) {
        console.error('방 정보 조회 실패:', err);
        navigate('/main');
      }
    };

    fetchRoom();
  }, [roomId, navigate]);

  // LiveKit 정보 없으면 메인으로
  useEffect(() => {
    if (!serverUrl || !token) {
      navigate('/main');
    }
  }, [serverUrl, token, navigate]);

  const handleSelectUser = useCallback((userId) => {
    setSelectedUserId(userId);
  }, []);

  const handleToggleChat = useCallback(() => {
    setIsChatOpen((prev) => !prev);
  }, []);

  const handleDeviceSetting = useCallback(() => {
    console.log('기기 세팅 클릭');
  }, []);

  const handleRoomSetting = useCallback(() => {
    setIsEditRoomModalOpen(true);
  }, []);

  const handleCloseEditRoomModal = useCallback(() => {
    setIsEditRoomModalOpen(false);
  }, []);

  const handleSubmitEditRoom = useCallback(
    async ({ maxUsers, isPrivate, pin }) => {
      const payload = {
        title: roomInfo.title,
        maxUsers: Number.parseInt(String(maxUsers), 10),
        isPrivate: Boolean(isPrivate),
        pin: Boolean(isPrivate) ? String(pin ?? '') : '',
      };

      await lobbyManager.updateRoom(payload);
      setIsEditRoomModalOpen(false);

      const info = await lobbyManager.fetchRoomInfo();
      setRoomInfo(info);
    },
    [roomInfo.title]
  );

  const handleReadyToggle = useCallback(() => {
    setIsReady((prev) => !prev);
  }, []);

  const handleStartGame = useCallback(() => {
    console.log('게임 시작');
    navigate('/game');
  }, [navigate]);

  const handleLeave = useCallback(() => {
    clearJoinInfo();
    navigate('/main');
  }, [clearJoinInfo, navigate]);

  if (!serverUrl || !token) {
    return (
      <div
        style={{
          width: '100%',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a1a 50%, #0a0a0f 100%)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ color: '#FF0000', fontSize: 24, marginBottom: 16 }}>로딩 중...</h2>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        width: '100%',
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a1a 50%, #0a0a0f 100%)',
        padding: 16,
      }}
    >
      <LiveKitRoom
        video={true}
        audio={true}
        token={token}
        serverUrl={serverUrl}
        connect={true}
        onConnected={() => {
          console.log('✅ LiveKit 연결 성공!');
        }}
        onDisconnected={() => {
          console.log('🔌 LiveKit 연결 종료');
        }}
        onError={(error) => {
          console.error('❌ LiveKit 연결 오류:', error);
        }}
        data-lk-theme="default"
        style={{ height: '100%' }}
      >
        <RoomContent
          roomInfo={roomInfo}
          selectedUserId={selectedUserId}
          onSelectUser={handleSelectUser}
          isChatOpen={isChatOpen}
          onToggleChat={handleToggleChat}
          currentUserId={currentUserId}
          isHost={isHost}
          isReady={isReady}
          onDeviceSetting={handleDeviceSetting}
          onRoomSetting={handleRoomSetting}
          onReadyToggle={handleReadyToggle}
          onStartGame={handleStartGame}
          onLeave={handleLeave}
          isEditRoomModalOpen={isEditRoomModalOpen}
          onCloseEditRoomModal={handleCloseEditRoomModal}
          onSubmitEditRoom={handleSubmitEditRoom}
        />
      </LiveKitRoom>
    </div>
  );
};

// ============================================================
// Helper Functions
// ============================================================

/**
 * userId 기반 일관된 색상 생성
 */
const getRandomColor = (userId) => {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];
  const index = userId ? userId.charCodeAt(0) % colors.length : 0;
  return colors[index];
};

export default LobbyContainer;
