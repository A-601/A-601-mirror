// src/containers/LobbyContainer.jsx
import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import LobbyHeader from '../components/Lobby/LobbyHeader';
import VideoGrid from '../components/Lobby/VideoGrid';
import ChatPanel from '../components/Lobby/ChatPanel';
import ControlBar from '../components/Lobby/ControlBar';

import { useRoomStore } from '../store'
import { lobbyManager } from '../hooks/lobby/lobbyManager'

import EditRoomModal from '../components/modal/editRoomModal';

// ============================================================
// 더미 데이터 (API 연동 전까지 사용)
// ============================================================
const DUMMY_PARTICIPANTS = [
  { id: '1', nickname: 'Player1', isLocal: true, isMicOn: false, isCamOn: false, color: '#FF6B6B' },
  { id: '2', nickname: 'Player2', isLocal: false, isMicOn: true, isCamOn: false, color: '#4ECDC4' },
  { id: '3', nickname: 'Player3', isLocal: false, isMicOn: true, isCamOn: false, color: '#45B7D1' },
  { id: '4', nickname: 'Player4', isLocal: false, isMicOn: true, isCamOn: false, color: '#96CEB4' },
  { id: '5', nickname: 'Player5', isLocal: false, isMicOn: true, isCamOn: false, color: '#FFEAA7' },
  { id: '6', nickname: 'Player6', isLocal: false, isMicOn: true, isCamOn: false, color: '#DDA0DD' },
];

const DUMMY_MESSAGES = [
  { id: '1', userId: '1', nickname: '플레이어1', message: '안녕하세요!', color: '#FF6B6B' },
  { id: '2', userId: '2', nickname: '플레이어2', message: '반갑습니다~', color: '#4ECDC4' },
  { id: '3', userId: '3', nickname: '플레이어3', message: '게임 시작할까요?', color: '#45B7D1' },
  { id: '4', userId: '4', nickname: '플레이어4', message: '준비됐습니다', color: '#96CEB4' },
  { id: '5', userId: '5', nickname: '플레이어5', message: 'ㄱㄱ', color: '#FFEAA7' },
];

const LobbyContainer = () => {
  const navigate = useNavigate();
  const roomId = useRoomStore((state) => state.roomId)

  // ============================================================
  // State
  // ============================================================
  const [roomInfo, setRoomInfo] = useState({
    title: '기묘한 우주선',
    maxUsers: 6,
    isPrivate: false,
    pin: '',
  });

  const [participants, setParticipants] = useState(DUMMY_PARTICIPANTS);
  const [messages, setMessages] = useState(DUMMY_MESSAGES);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isReady, setIsReady] = useState(false);

  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false);

  // 현재 사용자 정보 (TODO: 실제 로그인 정보로 대체)
  const currentUserId = '1';
  const isHost = true; // TODO: 실제 방장 여부 확인

  // ============================================================
  // API 연동: 방 정보 조회
  // ============================================================
  useEffect(() => {
    if (!roomId) return

    const fetchRoom = async () => {
      try {
        const info = await lobbyManager.fetchRoomInfo()
        setRoomInfo(info)
      } catch (err) {
        console.error('방 정보 조회 실패:', err)
        navigate('/main')
      }
    }

    fetchRoom()
  }, [roomId, navigate])

  // ============================================================
  // Handlers
  // ============================================================

  const handleSelectUser = useCallback((userId) => {
    setSelectedUserId(userId);
  }, []);

  const handleToggleChat = useCallback(() => {
    setIsChatOpen((prev) => !prev);
  }, []);

  const handleSendMessage = useCallback((message) => {
    const newMessage = {
      id: Date.now().toString(),
      userId: currentUserId,
      nickname: '나',
      message,
      color: '#FF6B6B',
    };
    setMessages((prev) => [...prev, newMessage]);
  }, [currentUserId]);

  /**
   * 기기 세팅 핸들러
   */
  const handleDeviceSetting = useCallback(() => {
    console.log('기기 세팅 클릭');
  }, []);

  /**
   * 방 세팅(모달 열기)
   */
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
    }

    await lobbyManager.updateRoom(payload)

    setIsEditRoomModalOpen(false)

    const info = await lobbyManager.fetchRoomInfo()
    setRoomInfo(info)
  },
  [roomInfo.title]
)

  const handleReadyToggle = useCallback(() => {
    setIsReady((prev) => !prev);
  }, []);

  const handleStartGame = useCallback(() => {
    console.log('게임 시작');
    navigate('/game');
  }, [navigate]);

  const handleLeave = useCallback(() => {
    navigate('/main');
  }, [navigate]);

  // ============================================================
  // Computed Values
  // ============================================================
  const allReady = participants
    .filter((p) => !p.isLocal)
    .every((p) => p.isReady);

  // ============================================================
  // Render
  // ============================================================
  return (
    <div
      style={{
        width: '100%',
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a1a 50%, #0a0a0f 100%)',
        padding: 16,
      }}
    >
      {/* 헤더 */}
      <LobbyHeader
        title={roomInfo.title}
        currentUsers={participants.length}
        maxUsers={roomInfo.maxUsers}
        isHost={isHost}
      />

      {/* 메인 콘텐츠 */}
      <div style={{ display: 'flex', gap: 16, height: 'calc(100vh - 180px)' }}>
        {/* 비디오 그리드 + 컨트롤 */}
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
            participants={participants.slice(0, roomInfo.maxUsers)}
            maxPlayers={roomInfo.maxUsers}
            selectedUserId={selectedUserId}
            onSelectUser={handleSelectUser}
          />

          <ControlBar
            isHost={isHost}
            isReady={isReady}
            allReady={allReady}
            onDeviceSetting={handleDeviceSetting}
            onRoomSetting={handleRoomSetting}
            onReadyToggle={handleReadyToggle}
            onStartGame={handleStartGame}
            onLeave={handleLeave}
          />
        </div>

        {/* 채팅 패널 */}
        <ChatPanel
          messages={messages}
          isOpen={isChatOpen}
          onClose={handleToggleChat}
          onSendMessage={handleSendMessage}
          currentUserId={currentUserId}
        />
      </div>

      {/* 채팅 열기 버튼 */}
      {!isChatOpen && (
        <button
          onClick={handleToggleChat}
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

      {/* EditRoomModal 렌더링 + 수정완료 연결 */}
      <EditRoomModal
        isOpen={isEditRoomModalOpen}
        onClose={handleCloseEditRoomModal}
        onSubmit={handleSubmitEditRoom}
        currentTitle={roomInfo.title}
      />
    </div>
  );
};

export default LobbyContainer;
