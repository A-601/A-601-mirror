// src/containers/LobbyContainer.jsx
import { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { LiveKitRoom, useRoomContext } from '@livekit/components-react';
import '@livekit/components-styles';
import { DeviceSettingModal } from '../components/modal/DeviceSettingModal';

import LobbyHeader from '../components/Lobby/LobbyHeader';
import LobbyVideoGrid from '../components/Lobby/VideoGrid';
import ChatPanel from '../components/Lobby/ChatPanel';
import ControlBar from '../components/Lobby/ControlBar';
import EditRoomModal from '../components/modal/editRoomModal';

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
        title={roomInfo.title}
        currentUsers={0}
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
          <LobbyVideoGrid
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
          currentUserId={currentUserId}
        />
      </div>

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
  const [isDeviceSettingModalOpen, setIsDeviceSettingModalOpen] = useState(false); 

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
    setIsDeviceSettingModalOpen(true); 
  }, []);

  const handleCloseDeviceSettingModal = useCallback(() => {
    setIsDeviceSettingModalOpen(false);
  }, []);

  const handleCompleteDeviceSetting = useCallback(
    async ({ videoEnabled, audioEnabled }) => {
      const { localParticipant } = useRoomStore.getState();
      
      try {
        if (localParticipant) {
          await localParticipant.setCameraEnabled(videoEnabled);
          await localParticipant.setMicrophoneEnabled(audioEnabled);
          console.log('✅ 기기 설정 적용:', { videoEnabled, audioEnabled });
        }
        
        setIsDeviceSettingModalOpen(false);
      } catch (error) {
        console.error('❌ 기기 설정 실패:', error);
        alert('기기 설정에 실패했습니다.');
      }
    },
    []
  );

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

      <DeviceSettingModal
        isOpen={isDeviceSettingModalOpen}
        onClose={handleCloseDeviceSettingModal}
        onComplete={handleCompleteDeviceSetting}
      />
    </div>
  );
};

export default LobbyContainer;