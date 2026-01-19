import React, { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import {
  LiveKitRoom,
  VideoConference,
} from '@livekit/components-react';
import '@livekit/components-styles';
import api from '../lib/api';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

export default function GameRoom() {
  const { roomId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const roomPassword = location.state?.password || '';

  const [token, setToken] = useState('');
  const [liveKitUrl, setLiveKitUrl] = useState('');
  const [error, setError] = useState(null);
  const [stompClient, setStompClient] = useState(null);
  const [gamePhase, setGamePhase] = useState(null);
  const [currentTurn, setCurrentTurn] = useState(null);
  const [currentUsers, setCurrentUsers] = useState(null);
  const [timerEnd, setTimerEnd] = useState(null);
  const [isRoomOwner, setIsRoomOwner] = useState(false);
  const [gameStatus, setGameStatus] = useState('WAITING');
  const [logs, setLogs] = useState([]);

  const addLog = (msg) => setLogs((prev) => [...prev, msg]);

  // 방 토픽 구독 함수
  const subscribeToRoomTopics = (client, roomId) => {
    // 사용자 입장
    client.subscribe(`/topic/room/${roomId}/user-joined`, (message) => {
      const event = JSON.parse(message.body);
      addLog(`👥 ${event.userId} 입장`);
    });

    // 사용자 퇴장
    client.subscribe(`/topic/room/${roomId}/user-left`, (message) => {
      const event = JSON.parse(message.body);
      addLog(`👤 ${event.userId} 퇴장`);
    });

    // 채팅 메시지
    client.subscribe(`/topic/room/${roomId}/chat`, (message) => {
      const msg = JSON.parse(message.body);
      addLog(`💬 [${msg.userId}]: ${msg.content}`);
    });

    // 게임 페이즈 변경
    client.subscribe(`/topic/room/${roomId}/game-phase`, (message) => {
      const payload = JSON.parse(message.body);
      const data = payload.data || {};
      setGamePhase(data.phase);
      setCurrentTurn(data.currentTurn);
      setCurrentUsers(data.currentUsers);
      if (data.timerEnd) {
        setTimerEnd(new Date(Number(data.timerEnd)));
      }
      const phaseText = data.phase === 'DAY' ? '☀️ 낮' : data.phase === 'NIGHT' ? '🌙 밤' : '⚔️ 방어';
      addLog(`🔄 ${phaseText} (턴: ${data.currentTurn})`);
    });

    // 게임 시작
    client.subscribe(`/topic/room/${roomId}/game-start`, (message) => {
      const event = JSON.parse(message.body);
      setGameStatus('PLAYING');
      addLog(`🎮 게임 시작: ${event.message}`);
    });

    // 게임 종료
    client.subscribe(`/topic/room/${roomId}/game-end`, (message) => {
      const event = JSON.parse(message.body);
      setGameStatus('WAITING');
      addLog(`🏁 게임 종료: ${event.message}`);
    });

    // 방장 변경
    client.subscribe(`/topic/room/${roomId}/host-changed`, (message) => {
      const event = JSON.parse(message.body);
      const currentUserId = sessionStorage.getItem('userId');
      if (event.newHostId === currentUserId) {
        setIsRoomOwner(true);
        addLog(`👑 당신이 새로운 방장이 되었습니다`);
      } else {
        addLog(`👑 ${event.newHostId}님이 새 방장이 되었습니다`);
      }
    });

    addLog('✅ 모든 방 토픽 구독 완료');
  };

  useEffect(() => {
    const initRoom = async () => {
      try {
        addLog('🔄 방 연결 중...');
        
        // 1. 방 참여 가능 여부 확인 (새로고침 시에도 이미 참가한 경우 true 반환)
        const checkRes = await api.get(`/rooms/check/${roomId}`);
        if (!checkRes.data.canJoin) {
            alert("이미 참여 인원이 가득 찼거나 입장이 불가능한 방입니다.");
            navigate('/rooms');
            return;
        }

        // 2. 방 참가 요청 (토큰 발급) - 새로고침 시 재참가 처리
        const res = await api.post(`/room/join/${roomId}`, { 
            password: roomPassword 
        });

        // Backend returns 200 OK even for errors like "Full Room", with message in body
        if (!res.data.token) {
             throw new Error(res.data.message || "입장 실패");
        }
        
        const { token, liveKitUrl, isHost } = res.data;
        setToken(token);
        setLiveKitUrl(liveKitUrl);
        setIsRoomOwner(isHost || false);  // 방장 여부 설정
        addLog(isHost ? '👑 당신은 방장입니다' : '📝 참가자로 입장했습니다');
        addLog('✅ LiveKit 토큰 발급 완료');

      } catch (err) {
        console.error(err);
        const errMsg = err.response?.data?.message || err.message || "Unknown error";
        setError(errMsg);
        alert(`입장 실패: ${errMsg}`);
        navigate('/rooms');
      }
    };

    if (roomId) {
      initRoom();
    }
  }, [roomId, roomPassword, navigate]);

  // WebSocket Connection for Presence/Room State
  useEffect(() => {
    if (!token || !roomId) return;

    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080';
    const socketUrl = `${baseUrl.replace('/api', '')}/ws-stomp`;
    
    console.log("Connecting to WS:", socketUrl);

    const socket = new SockJS(socketUrl);
    let connectionTimeout;

    const handleConnectionFailure = async () => {
        addLog('❌ 게임 서버 연결 실패');
        try {
            await api.post(`/room/leave/${roomId}`);
        } catch (error) {
            console.error(error);
        }
        navigate('/rooms');
    };

    const client = new Client({
      webSocketFactory: () => socket,
      connectHeaders: {
        Authorization: `Bearer ${sessionStorage.getItem('accessToken')}`
      },
      onConnect: () => {
        clearTimeout(connectionTimeout);
        addLog('✅ WebSocket 연결 성공');
        console.log('Connected to WS');

        // 개인 응답 토픽 구독 먼저
        const userId = sessionStorage.getItem('userId') || 'unknown';
        client.subscribe(`/topic/connect-response/${userId}`, (message) => {
          try {
            const response = JSON.parse(message.body);
            console.log('방 연결 응답:', response);
            
            if (response.success) {
              addLog('✅ 방 입장 완료');
              // 방 토픽 구독
              subscribeToRoomTopics(client, roomId);
            } else {
              addLog('❌ 방 연결 실패: ' + response.message);
            }
          } catch (e) {
            console.error('응답 파싱 오류:', e);
          }
        });

        // 방 연결 요청 전송
        client.publish({
          destination: '/app/room/connect',
          body: JSON.stringify({
            roomId: roomId,
            password: roomPassword || null
          })
        });

        setStompClient(client);
      },
      onStompError: (frame) => {
        console.error('Broker reported error: ' + frame.headers['message']);
        addLog('❌ WebSocket 오류: ' + frame.headers['message']);
        handleConnectionFailure();
      },
    });

    client.beforeConnect = () => {
        const accessToken = sessionStorage.getItem('accessToken');
        client.connectHeaders = {
            Authorization: `Bearer ${accessToken}`
        };
    };

    client.activate();

    connectionTimeout = setTimeout(() => {
        if (!client.connected) {
            console.error("WebSocket Connection Timeout");
            handleConnectionFailure();
        }
    }, 10000);

    const handleBeforeUnload = () => {
        if (client && client.connected) {
             console.log("Browser closing -> Disconnecting WS");
             client.deactivate();
        }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearTimeout(connectionTimeout);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (client && client.connected) {
        client.deactivate();
      }
    };
  }, [token, roomId]);

  const onLeave = async () => {
    try {
      // WebSocket으로 방 나가기 알림 전송 (다른 사용자들에게 알림)
      if (stompClient && stompClient.connected) {
        stompClient.publish({
          destination: `/app/room/${roomId}/leave`,
          body: null
        });
      }
      
      // HTTP API로 방 나가기 처리
      if (token) {
         await api.post(`/room/leave/${roomId}`);
      }
      
      // WebSocket 연결 해제
      if (stompClient && stompClient.connected) {
        stompClient.deactivate();
      }
    } catch (err) {
      console.error("Error leaving room:", err);
    }
    navigate('/rooms');
  };

  const startGame = () => {
    if (stompClient && stompClient.connected) {
      addLog('🎮 게임 시작 요청 중...');
      stompClient.publish({ destination: `/app/room/${roomId}/start` });
    } else {
      alert('게임 서버에 연결되지 않았습니다');
    }
  };

  const stopGame = () => {
    if (stompClient && stompClient.connected) {
      addLog('🛑 게임 종료 요청 중...');
      stompClient.publish({ destination: `/app/room/${roomId}/stop` });
    } else {
      alert('게임 서버에 연결되지 않았습니다');
    }
  };

  if (error) {
     return <div className="text-mint text-center mt-20">Error loading room: {error}</div>;
  }

  if (!token) {
    return <div className="text-mint text-center mt-20">Loading Room Environment...</div>;
  }

  return (
    <LiveKitRoom
      video={true}
      audio={true}
      token={token}
      serverUrl={liveKitUrl}
      data-lk-theme="default"
      onDisconnected={onLeave}
      style={{ height: '100vh', display: 'flex' }}
    >
      <GameContent 
        roomId={roomId} 
        onLeave={onLeave}
        isRoomOwner={isRoomOwner}
        gameStatus={gameStatus}
        gamePhase={gamePhase}
        currentTurn={currentTurn}
        currentUsers={currentUsers}
        timerEnd={timerEnd}
        logs={logs}
        stompClient={stompClient}
        onStartGame={startGame}
        onStopGame={stopGame}
      />
    </LiveKitRoom>
  );
}

function GameContent({ 
  roomId, 
  onLeave,
  isRoomOwner,
  gameStatus,
  gamePhase,
  currentTurn,
  currentUsers,
  timerEnd,
  logs,
  stompClient,
  onStartGame,
  onStopGame
}) {
  const [msg, setMsg] = useState('');

  const sendChat = () => {
    if (msg.trim() && stompClient && stompClient.connected) {
      stompClient.publish({ destination: `/app/room/${roomId}/chat`, body: JSON.stringify(msg) });
      setMsg('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChat();
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="flex w-full h-full bg-gray-900">
      {/* 왼쪽: LiveKit 영상 */}
      <div className="flex-1 relative bg-black">
        <VideoConference />
      </div>

      {/* 오른쪽: 게임 정보 + 채팅 + 로그 */}
      <div className="w-80 bg-gray-800 border-l border-gray-700 flex flex-col text-mint">
        {/* 게임 상태 표시 */}
        <div className="p-4 border-b border-gray-700">
          <div className="mb-3">
            <div className="text-sm text-gray-400">방 ID: {roomId}</div>
            <div className="text-lg font-bold mt-2">
              {gamePhase === 'DAY' ? '☀️ 낮' : gamePhase === 'NIGHT' ? '🌙 밤' : gamePhase === 'DEFENSE' ? '⚔️ 방어' : '대기 중'}
            </div>
          </div>
          
          {gameStatus === 'PLAYING' && (
            <div className="bg-gray-700 p-2 rounded text-sm">
              <div>턴: {currentTurn}</div>
              <div>인원: {currentUsers}</div>
              {timerEnd && (
                <div>타이머 종료: {formatTime(timerEnd)}</div>
              )}
            </div>
          )}

          {/* 방장 버튼 */}
          {isRoomOwner && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={onStartGame}
                disabled={gameStatus === 'PLAYING'}
                className={`flex-1 py-2 rounded font-bold text-sm ${
                  gameStatus === 'PLAYING'
                    ? 'bg-gray-600 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                🎮 시작
              </button>
              <button
                onClick={onStopGame}
                disabled={gameStatus !== 'PLAYING'}
                className={`flex-1 py-2 rounded font-bold text-sm ${
                  gameStatus !== 'PLAYING'
                    ? 'bg-gray-600 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                🛑 종료
              </button>
            </div>
          )}

          {/* 나가기 버튼 */}
          <button
            onClick={onLeave}
            className="w-full mt-3 py-2 bg-gray-600 hover:bg-gray-700 rounded font-bold text-sm"
          >
            나가기
          </button>
        </div>

        {/* 채팅 */}
        <div className="flex-1 flex flex-col border-b border-gray-700">
          <div className="px-4 py-2 font-bold text-sm border-b border-gray-700">
            💬 채팅
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {logs.filter(log => log.startsWith('💬')).map((log, i) => (
              <div key={i} className="text-sm bg-gray-700 p-2 rounded">
                {log.replace('💬 ', '')}
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-gray-700 space-y-2">
            <input
              type="text"
              placeholder="메시지 입력..."
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full p-2 rounded bg-gray-700 border border-gray-600 text-sm focus:outline-none"
            />
            <button
              onClick={sendChat}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 rounded font-bold text-sm"
            >
              전송
            </button>
          </div>
        </div>

        {/* 로그 */}
        <div className="h-48 flex flex-col border-t border-gray-700">
          <div className="px-4 py-2 font-bold text-sm border-b border-gray-700">
            📜 로그
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {logs.map((log, i) => (
              <div key={i} className="text-xs text-mint font-mono">
                {log}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
