// src/containers/LobbyContainer.jsx
import React, { useState } from 'react';
import VideoGridTest from '../components/Lobby/VideoGridTest';
import ChatPanelTest from '../components/lobby/ChatPanelTest';
import LobbyControlsTest from '../components/Lobby/LobbyControlsTest';

/**
 * 더미 참가자 데이터
 * - 6명 또는 8명으로 변경 가능
 */
const DUMMY_PARTICIPANTS_6 = [
  { id: '1', nickname: 'Player1', isLocal: true, isMicOn: true, isCamOn: true },
  { id: '2', nickname: 'GoodGame', isLocal: false, isMicOn: true, isCamOn: true },
  { id: '3', nickname: '마피아킬러', isLocal: false, isMicOn: false, isCamOn: true },
  { id: '4', nickname: 'SpaceShip', isLocal: false, isMicOn: true, isCamOn: false },
  { id: '5', nickname: '우주비행사', isLocal: false, isMicOn: true, isCamOn: true },
  { id: '6', nickname: 'Alien_X', isLocal: false, isMicOn: false, isCamOn: false },
];

const DUMMY_PARTICIPANTS_8 = [
  ...DUMMY_PARTICIPANTS_6,
  { id: '7', nickname: 'NewPlayer7', isLocal: false, isMicOn: true, isCamOn: true },
  { id: '8', nickname: 'NewPlayer8', isLocal: false, isMicOn: false, isCamOn: true },
];

/**
 * 더미 채팅 메시지
 */
const DUMMY_MESSAGES = [
  { id: '1', userId: 'system', type: 'system', message: 'Player1님이 입장했습니다.', timestamp: Date.now() - 60000 },
  { id: '2', userId: '2', nickname: 'GoodGame', message: '안녕하세요!', timestamp: Date.now() - 50000 },
  { id: '3', userId: '3', nickname: '마피아킬러', message: '오늘 게임 기대됩니다 ㅎㅎ', timestamp: Date.now() - 40000 },
  { id: '4', userId: '1', nickname: 'Player1', message: '다들 준비되셨나요?', timestamp: Date.now() - 30000 },
  { id: '5', userId: 'system', type: 'system', message: 'SpaceShip님이 준비했습니다.', timestamp: Date.now() - 20000 },
];

const LobbyContainer = () => {
  // 참가자 수 설정 (6명 또는 8명)
  const [maxPlayers, setMaxPlayers] = useState(6);
  const participants = maxPlayers === 6 ? DUMMY_PARTICIPANTS_6 : DUMMY_PARTICIPANTS_8;

  // 채팅 상태
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [messages, setMessages] = useState(DUMMY_MESSAGES);

  // 미디어 상태
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);

  // 준비 상태
  const [readyStates, setReadyStates] = useState({
    '2': true,
    '4': true,
    '5': true,
  });

  // 현재 사용자
  const currentUser = { id: '1', nickname: 'Player1' };
  const isHost = true; // 테스트용으로 방장 설정

  /**
   * 채팅 메시지 전송
   */
  const handleSendMessage = (message) => {
    const newMessage = {
      id: Date.now().toString(),
      userId: currentUser.id,
      nickname: currentUser.nickname,
      message,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, newMessage]);
  };

  /**
   * 채팅창 토글
   */
  const handleToggleChat = () => {
    setIsChatOpen((prev) => !prev);
  };

  /**
   * 마이크 토글
   */
  const handleToggleMic = () => {
    setIsMicOn((prev) => !prev);
  };

  /**
   * 카메라 토글
   */
  const handleToggleCam = () => {
    setIsCamOn((prev) => !prev);
  };

  /**
   * 준비 상태 토글
   */
  const handleToggleReady = () => {
    setReadyStates((prev) => ({
      ...prev,
      [currentUser.id]: !prev[currentUser.id],
    }));
  };

  /**
   * 참가자 수 변경 (테스트용)
   */
  const handleChangeMaxPlayers = () => {
    setMaxPlayers((prev) => (prev === 6 ? 8 : 6));
  };

  return (
    <div className="flex gap-4 h-screen p-4">
      {/* 메인 영역 */}
      <div
        className={`flex flex-col gap-4 transition-all duration-300 ${
          isChatOpen ? 'flex-1' : 'w-full'
        }`}
      >
        {/* 헤더 */}
        <div className="flex items-center justify-between px-6 py-4 bg-black/30 backdrop-blur-sm rounded-lg border border-red-500/30">
          <div className="flex items-center gap-3">
            <div className="text-red-500 text-2xl font-bold">∑</div>
            <h1 className="text-red-500 text-xl font-bold tracking-wider">
              기묘한 우주선
            </h1>
            <span className="text-gray-400 text-sm">MEMON</span>
          </div>
          <div className="flex items-center gap-4">
            {/* 테스트용 참가자 수 변경 버튼 */}
            <button
              onClick={handleChangeMaxPlayers}
              className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded transition-colors"
            >
              {maxPlayers}명 모드 (클릭하여 변경)
            </button>
            <div className="text-white text-sm">
              참가자: {participants.length} / {maxPlayers}
            </div>
          </div>
        </div>

        {/* 비디오 그리드 */}
        <VideoGridTest
          participants={participants}
          maxPlayers={maxPlayers}
          currentUserId={currentUser.id}
        />

        {/* 하단 컨트롤 */}
        <LobbyControlsTest
          isMicOn={isMicOn}
          isCamOn={isCamOn}
          isHost={isHost}
          isReady={readyStates[currentUser.id] || false}
          onToggleMic={handleToggleMic}
          onToggleCam={handleToggleCam}
          onToggleReady={handleToggleReady}
          onLeave={() => alert('나가기 클릭됨')}
          onStart={() => alert('게임 시작!')}
        />
      </div>

      {/* 채팅 패널 */}
      <ChatPanelTest
        isOpen={isChatOpen}
        messages={messages}
        currentUserId={currentUser.id}
        onToggle={handleToggleChat}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
};

export default LobbyContainer;