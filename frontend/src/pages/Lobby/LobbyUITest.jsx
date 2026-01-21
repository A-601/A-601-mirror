import React, { useEffect, useState } from 'react';
import { Card } from 'antd';
import { createStyles } from 'antd-style';
import { MicOff, Users, MessageCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/useRoomStore';
import { useLiveKit } from '../../hooks/useLobbyLiveKit';

/**
 * UserCam 스타일 (RoomCardItem 스타일 활용)
 */
const useUserCamStyles = createStyles(() => ({
  root: {
    width: '100%',
    height: '100%',
    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
    borderRadius: 8,
    boxShadow: '0px 0px 26px #7a0606',
    border: '1px solid #FF0000',
    transition: 'all 0.3s',
    overflow: 'hidden',
    '&:hover': {
      borderColor: '#00BFFF',
      boxShadow: '0 4px 12px rgba(0, 191, 255, 0.5)',
    },

  },
  selected: {
    borderColor: '#00BFFF',
    boxShadow: '0 4px 20px rgba(0, 191, 255, 0.7)',
  },
}));

/**
 * 더미 참가자 데이터
 */
const DUMMY_PARTICIPANTS = [
  { id: '1', nickname: 'goodGame', isLocal: true, isMicOn: false, isCamOn: false, color: '#FF6B6B' },
  { id: '2', nickname: 'goodGame', isLocal: false, isMicOn: true, isCamOn: false, color: '#4ECDC4' },
  { id: '3', nickname: 'goodGame', isLocal: false, isMicOn: true, isCamOn: false, color: '#45B7D1' },
  { id: '4', nickname: 'goodGame', isLocal: false, isMicOn: true, isCamOn: false, color: '#96CEB4' },
  { id: '5', nickname: 'goodGame', isLocal: false, isMicOn: true, isCamOn: false, color: '#FFEAA7' },
  { id: '6', nickname: 'goodGame', isLocal: false, isMicOn: true, isCamOn: false, color: '#DDA0DD' },
];

/**
 * 더미 채팅 메시지
 */
const DUMMY_MESSAGES = [
  { id: '1', nickname: '플레이어1', message: '안녕하세요!', color: '#FF6B6B' },
  { id: '2', nickname: '플레이어2', message: '반갑습니다~', color: '#4ECDC4' },
  { id: '3', nickname: '플레이어3', message: '게임 시작할까요?', color: '#45B7D1' },
  { id: '4', nickname: '플레이어4', message: '준비됐습니다', color: '#96CEB4' },
  { id: '5', nickname: '플레이어5', message: 'ㄱㄱ', color: '#FFEAA7' },
  { id: '6', nickname: '플레이어1', message: '좋아요!', color: '#FF6B6B' },
  { id: '7', nickname: '플레이어2', message: '시작해요', color: '#4ECDC4' },
  { id: '8', nickname: '플레이어3', message: '오늘 이기자', color: '#45B7D1' },
  { id: '9', nickname: '플레이어4', message: '화이팅!', color: '#96CEB4' },
  { id: '10', nickname: '플레이어5', message: '렛츠고', color: '#FFEAA7' },
];

/**
 * 개별 유저 카메라 컴포넌트
 */
const UserCam = ({ participant, isSelected, onClick, audioRef }) => {
  const { styles, cx } = useUserCamStyles();
  const [isSpeaking, setIsSpeaking]=useState(false);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (!participant) return;

    // 말하는 중 이벤트
    const handleSpeakingChanged = (speaking) => {
      setIsSpeaking(speaking);
    };

    // 마이크 음소거 이벤트
    const handleMuteChanged = () => {
      const audioTrack = participant.getTrackPublication('microphone');
      setIsMuted(audioTrack?.isMuted ?? true);
    };

    participant.on('isSpeakingChanged', handleSpeakingChanged);
    participant.on('trackMuted', handleMuteChanged);
    participant.on('trackUnmuted', handleMuteChanged);

    // 초기 상태 설정
    handleMuteChanged();

    return () => {
      participant.off('isSpeakingChanged', handleSpeakingChanged);
      participant.off('trackMuted', handleMuteChanged);
      participant.off('trackUnmuted', handleMuteChanged);
    };
  }, [participant]);

  // 오디오 엘리먼트 연결 (원격 참가자만)
  useEffect(() => {
    if (!participant || participant.isLocal || !audioRef.current) return;

    const audioTrack = participant.getTrackPublication('microphone');
    if (audioTrack && audioTrack.track) {
      audioTrack.track.attach(audioRef.current);
    }

    return () => {
      if (audioTrack && audioTrack.track) {
        audioTrack.track.detach();
      }
    };
  }, [participant, audioRef]);

  if (!participant) {
    // 빈 슬롯
    return (
      <div
        style={{
          background: 'rgba(26, 26, 46, 0.5)',
          borderRadius: 8,
          border: '2px dashed rgba(255, 0, 0, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#4b5563',
          fontSize: 14,
        }}
      >
        대기 중...
      </div>
    );
  }

  const nickname = participant.identity || '알 수 없음';
  const isLocalUser = participant.isLocal;
  

  return (
    <>

      {/* 오디오 재생 (원격 참가자만) */}
      {!isLocalUser && <audio ref={audioRef} autoPlay/>}

      <Card
        className={cx(styles.root, isSelected && styles.selected)}
        bodyStyle={{
          padding: 0,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={onClick}
        hoverable
      >
        {/* 카메라 영역 */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)',
            position: 'relative',
          }}
        >
        {/* 마이크 상태 아이콘 */}
          <div
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              background: isMuted
                ? 'rgba(255, 0, 0, 0.8)'
                : 'rgba(0, 255, 0, 0.8)',
              borderRadius: 4,
              padding: '4px 6px',
              display: 'flex',
              alignItems: 'center',
              gap: 2,
            }}
          >
            {isMuted ? (
              <MicOff size={14} color="#fff" />
            ) : (
              <Mic size={14} color="#fff" />
            )}
          </div>

          {/* 로컬 사용자 표시 */}
          {isLocalUser && (
            <div
              style={{
                position: 'absolute',
                top: 8,
                left: 8,
                background: 'rgba(0, 191, 255, 0.8)',
                borderRadius: 4,
                padding: '4px 8px',
                fontSize: 12,
                color: '#fff',
              }}
            >
              나
            </div>
          )}
        </div>

        {/* 닉네임 영역 */}
        <div
          style={{
            padding: '8px 12px',
            borderTop: '1px solid rgba(255, 0, 0, 0.3)',
            background: 'rgba(0, 0, 0, 0.5)',
          }}
        >
          <span style={{ color: '#fff', fontSize: 14 }}>{nickname}</span>
        </div>
      </Card>
    </>
  );
};

/**
 * 채팅 메시지 컴포넌트
 */
const ChatMessage = ({ nickname, message, color }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
    <div
      style={{
        width: 24,
        height: 24,
        borderRadius: '50%',
        background: color,
        flexShrink: 0,
      }}
    />
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ color: '#9ca3af', fontSize: 12 }}>{nickname}</span>
      </div>
      <p style={{ color: '#fff', fontSize: 13, margin: 0, wordBreak: 'break-word' }}>
        {message}
      </p>
    </div>
  </div>
);

/**
 * 컨트롤 버튼 컴포넌트
 */
const ControlButton = ({ icon, label, color, primary, onClick }) => (
  <button
    onClick={onClick}
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '12px 20px',
      background: primary ? color : '#ad8283' ,
      border: `2px solid ${color}`,
      borderRadius: 8,
      color: '#fff',
      fontSize: 20,
      fontWeight: 500,
      cursor: 'pointer',
      transition: 'all 0.2s',
    }}
  >
    {icon}
    {label}
  </button>
);

/**
 * 로비 페이지 메인 컴포넌트
 */
const LobbyUITest = () => {
  
  const navigate = useNavigate();
  
  // Zustand 상태
  const {
    roomId,
    liveKitUrl,
    token,
    participants,
    isConnected,
    isAudioEnabled,
    error,
    cleanup,
    clearJoinInfo,
  } = useRoomStore();

  // LiveKit 연결
  const { toggleMicrophone } = useLiveKit(liveKitUrl, token);

  //ui상태
  const [selectedUser, setSelectedUser] = useState(null);
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [chatInput, setChatInput] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(true);

    // 참가자 목록 변환 (Map → Array)
  const participantArray = Array.from(participants.values());
  const participantCount = participantArray.length;

  // 빈 슬롯 개수
  const emptySlots = Math.max(0, maxPlayers - participantCount);

  // 그리드 열 개수
  const gridCols = maxPlayers === 6 ? 3 : 4;

  // 연결 실패 시 에러 표시
  useEffect(() => {
    if (error) {
      alert(error);
    }
  }, [error]);

  // 나가기 버튼
  const handleLeave = () => {
    if (window.confirm('방을 나가시겠습니까?')) {
      cleanup();
      clearJoinInfo();
      navigate('/main');
    }
  };

  // 연결 중 표시
  if (!isConnected && liveKitUrl && token) {
    return (
      <div
        style={{
          width: '100%',
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a1a 50%, #0a0a0f 100%)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ color: '#FF0000', fontSize: 24, marginBottom: 16 }}>
            음성 채팅 연결 중...
          </h2>
          <p style={{ color: '#9ca3af' }}>잠시만 기다려주세요</p>
        </div>
      </div>
    );
  }

   return (
    <div
      style={{
        width: '100%',
        background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a1a 50%, #0a0a0f 100%)',
        padding: 16,
      }}
    >
      {/* 헤더 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
          padding: '12px 20px',
          borderRadius: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ color: '#FF0000', fontSize: 18, fontWeight: 'bold', margin: 0 }}>
              기묘한 우주선
            </h1>
            {roomId && (
              <p style={{ color: '#9ca3af', fontSize: 12, margin: '4px 0 0 0' }}>
                방 ID: {roomId}
              </p>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            onClick={() => setMaxPlayers(maxPlayers === 6 ? 8 : 6)}
            style={{
              padding: '6px 12px',
              background: 'rgba(139, 92, 246, 0.3)',
              border: '1px solid #8B5CF6',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            {maxPlayers}인승
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#9ca3af' }}>
            <Users size={16} />
            <span style={{ fontSize: 14 }}>
              {participantCount} / {maxPlayers}
            </span>
          </div>
          {/* 연결 상태 표시 */}
          <div
            style={{
              padding: '4px 8px',
              background: isConnected ? 'rgba(0, 255, 0, 0.2)' : 'rgba(255, 0, 0, 0.2)',
              border: `1px solid ${isConnected ? '#00FF00' : '#FF0000'}`,
              borderRadius: 4,
              fontSize: 12,
              color: isConnected ? '#00FF00' : '#FF0000',
            }}
          >
            {isConnected ? '🔊 연결됨' : '🔇 연결 안 됨'}
          </div>
        </div>
      </div>

      {/* 메인 콘텐츠 */}
      <div style={{ display: 'flex', gap: 16, height: 'calc(100vh - 180px)' }}>
        {/* 비디오 그리드 */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            transition: 'all 0.3s ease',
          }}
        >
          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: `repeat(${gridCols}, 1fr)`, // 백틱 유지
              gridTemplateRows: `repeat(2, 1fr)`,             // 백틱으로 수정
              gap: 12,
            }}
          >
            {/* 실제 참가자들 */}
            {participantArray.map((participant) => {
              const audioRef = React.createRef();
              return (
                <UserCam
                  key={participant.identity}
                  participant={participant}
                  isSelected={selectedUser === participant.identity}
                  onClick={() => setSelectedUser(participant.identity)}
                  audioRef={audioRef}
                />
              );
            })}

            {/* 빈 슬롯 */}
            {Array.from({ length: emptySlots }).map((_, idx) => (
              <UserCam key={`empty-${idx}`} participant={null} />
            ))}
          </div>

          {/* 하단 컨트롤 */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 12,
              padding: '16px 0',
            }}
          >
            <ControlButton
              icon={isAudioEnabled ? <Mic size={20} /> : <MicOff size={20} />}
              label={isAudioEnabled ? '마이크 켜짐' : '마이크 꺼짐'}
              color="#870D0F"
              primary
              onClick={toggleMicrophone}
            />
            <ControlButton label="기기 세팅" color="#870D0F" primary />
            <ControlButton label="방 세팅" color="#870D0F" primary />
            <ControlButton label="Ready / Start" color="#870D0F" />
            <ControlButton label="나가기" color="#870D0F" primary onClick={handleLeave} />
          </div>
        </div>

        {/* 채팅 패널 */}
        <div
          style={{
            width: isChatOpen ? 280 : 0,
            background: '#282A2E',
            borderRadius: 8,
            border: isChatOpen ? '1px solid rgba(255, 0, 0, 0.2)' : 'none',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            transition: 'all 0.3s ease',
            opacity: isChatOpen ? 1 : 0,
          }}
        >
          {/* 채팅 헤더 */}
          <div
            style={{
              padding: '12px 16px',
              borderBottom: '1px solid rgba(255, 0, 0, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageCircle size={18} color="#FF0000" />
              <span style={{ color: '#fff', fontSize: 14, fontWeight: 500 }}>채팅</span>
            </div>
            <button
              onClick={() => setIsChatOpen(false)}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 4,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={18} color="#9ca3af" />
            </button>
          </div>

          {/* 채팅 메시지 목록 */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 12,
            }}
          >
            {DUMMY_MESSAGES.map((msg) => (
              <ChatMessage key={msg.id} {...msg} />
            ))}
          </div>

          {/* 채팅 입력 */}
          <div
            style={{
              padding: 12,
              borderTop: '1px solid rgba(255, 0, 0, 0.2)',
              display: 'flex',
              gap: 8,
            }}
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="메시지 입력..."
              style={{
                flex: 1,
                padding: '8px 12px',
                background: 'rgba(0, 0, 0, 0.5)',
                border: '1px solid rgba(255, 0, 0, 0.3)',
                borderRadius: 6,
                color: '#fff',
                fontSize: 13,
                outline: 'none',
              }}
            />
            <button
              style={{
                padding: '8px 16px',
                background: '#FF0000',
                border: 'none',
                borderRadius: 6,
                color: '#fff',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              전송
            </button>
          </div>
        </div>
      </div>

      {/* 채팅 열기 버튼 */}
      {!isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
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
    </div>
  );
};

export default LobbyUITest;