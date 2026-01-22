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
  const [myRole, setMyRole] = useState(null);
  const [alienPartner, setAlienPartner] = useState(null);
  const [isAlive, setIsAlive] = useState(true);
  const [usedSkills, setUsedSkills] = useState({}); // { skillName: true/false }
  const [players, setPlayers] = useState([]); // 현재 방 플레이어 목록 (loginId)
  const [selfIdState, setSelfIdState] = useState(null); // 자기 식별자 (loginId)
  const [cctvResult, setCctvResult] = useState(null); // { targetUserId, isAlien, result } - UI 표시용
  const [pirateResult, setPirateResult] = useState(null); // { targetUserId, success } - UI 표시용

  const addLog = (msg) => setLogs((prev) => [...prev, msg]);

  const getRoleText = (role) => {
    const roleMap = {
      'ALIEN': '👽 외계인',
      'HUMAN': '👤 휴먼',
      'SYSTEM_ENGINEER': '🔧 시스템 엔지니어',
      'VIDEO_ENGINEER': '📹 영상 엔지니어',
      'PIRATE': '🤫 스톤어웨이',
      'NONE': '⏳ 미정'
    };
    return roleMap[role] || role;
  };

  // 방 토픽 구독 함수
  const subscribeToRoomTopics = (client, roomId, selfId) => {
    console.log('🔄 방 토픽 구독 함수 호출됨, roomId:', roomId);
    addLog('✅ 모든 방 토픽 구독 완료');
    
    // 사용자 입장
    client.subscribe(`/topic/room/${roomId}/user-joined`, (message) => {
      const event = JSON.parse(message.body);
      addLog(`👥 사용자 입장: ${event.userId}`);
      setPlayers((prev) => {
        if (!event?.userId) return prev;
        if (prev.includes(event.userId)) return prev;
        return [...prev, event.userId];
      });
    });

    // 사용자 퇴장
    client.subscribe(`/topic/room/${roomId}/user-left`, (message) => {
      const event = JSON.parse(message.body);
      addLog(`👤 사용자 퇴장: ${event.userId}`);
      setPlayers((prev) => prev.filter((id) => id !== event?.userId));
    });

    // 채팅 메시지
    client.subscribe(`/topic/room/${roomId}/chat`, (message) => {
      try {
        const msg = JSON.parse(message.body);
        addLog(`💬 [${msg.userId}]: ${msg.content}`);
      } catch (e) {
        // 문자열로 파싱된 경우
        const content = message.body.replace(/^\"|\"$/g, '');
        addLog(`💬 메시지: ${content}`);
      }
    });

    // 게임 상태 (game-status)
    client.subscribe(`/topic/room/${roomId}/game-status`, (message) => {
      try {
        const status = JSON.parse(message.body);
        addLog(`🎮 게임 상태: ${status.status}`);
        setGameStatus(status.status);
      } catch (e) {
        console.error('게임 상태 파싱 오류:', e);
      }
    });

    // 게임 페이즈 변경 (NIGHT 페이즈에서 스킬 활성화)
    client.subscribe(`/topic/room/${roomId}/game-phase`, (message) => {
      try {
        const payload = JSON.parse(message.body);
        const data = payload.data || {};
        const phase = data.phase;
        const turn = data.currentTurn;
        const users = data.currentUsers;
        const timerEnd = data.timerEnd ? new Date(Number(data.timerEnd)).toLocaleTimeString() : '';
        
        setGamePhase(phase);
        setCurrentTurn(turn);
        setCurrentUsers(users);
        if (data.timerEnd) {
          setTimerEnd(new Date(Number(data.timerEnd)));
        }
        
        const phaseText = phase === 'DAY' ? '☀️ 낮' : phase === 'NIGHT' ? '🌙 밤' : phase === 'DEFENSE' ? '⚔️ 방어' : '⏳ 대기 중';
        addLog(`🔄 [${phaseText}] turn=${turn} users=${users} timerEnd=${timerEnd}`);
      } catch (e) {
        console.error('페이즈 파싱 오류:', e);
      }
    });

    // ✅ 개인 토픽 구독: 역할 배정 및 CCTV 결과 (나에게만 오는 메시지)
    client.subscribe(`/topic/room/${roomId}/${selfId}`, (message) => {
      try {
        const payload = JSON.parse(message.body);
        console.log('📨 개인 토픽 수신 /topic/room/' + roomId + '/' + selfId + ':', payload);

        // VIDEO_VIEW 처리 (CCTV 결과)
        if (payload.type === 'VIDEO_VIEW') {
          console.log('🎥 CCTV 결과 수신:', payload);
          const { targetUserId, isAlien } = payload;
          setUsedSkills(prev => ({ ...prev, cctv: true }));
          const result = isAlien ? '👽 외계인입니다!' : '👤 일반인입니다!';
          setCctvResult({ targetUserId, isAlien, result });
          addLog(`🎥 CCTV 결과: ${targetUserId}는 ${result}`);
        }

        // PIRATE_SHOOT 처리 (밀항자 총 쏘기 결과)
        if (payload.type === 'PIRATE_SHOOT') {
          console.log('🔫 밀항자 총 쏘기 결과 수신:', payload);
          const { targetUserId, success } = payload;
          setUsedSkills(prev => ({ ...prev, pirate: true }));
          setPirateResult({ targetUserId, success });
          addLog(`🔫 총 쏘기 완료: ${targetUserId}를 공격했습니다!`);
        }

        // ACTION_FAILED 처리 (액션 실패)
        if (payload.type === 'ACTION_FAILED') {
          console.log('❌ 액션 실패:', payload);
          alert(payload.message);
        }

        // GAME_START 처리 (역할 할당)
        if (payload.type === 'GAME_START') {
          const data = payload.data || {};
          const role = data.role;
          const another = data.another || '';
          
          console.log(`✅ 역할 할당됨: role=${role}, another=${another}`);
          
          setMyRole(role);
          setAlienPartner(another);
          setIsAlive(true);
          
          const roleMap = {
            'ALIEN': '👽 외계인',
            'HUMAN': '👤 휴먼',
            'SYSTEM_ENGINEER': '🔧 시스템 엔지니어',
            'VIDEO_ENGINEER': '📹 영상 엔지니어',
            'PIRATE': '🤫 밀항자'
          };
          const roleText = roleMap[role] || role;
          addLog(`🎭 당신의 직업: ${roleText}`);
          
          if (another) {
            addLog(`👽 함께한 외계인: ${another}`);
          }
        }
      } catch (e) {
        console.error('개인 토픽 파싱 오류:', e);
      }
    });

    // 공용 토픽 구독: 일반 메시지 및 알림용 (기존 유지)
    client.subscribe(`/topic/room/${roomId}`, (message) => {
      try {
        const payload = JSON.parse(message.body);
        console.log('📨 공용 토픽 수신 /topic/room/' + roomId + ':', payload);
        
        // PLAYER_LIST 처리 (게임 시작 시 전체 플레이어 목록 수신)
        if (payload.type === 'PLAYER_LIST' && Array.isArray(payload.players)) {
          console.log('👥 플레이어 목록 업데이트:', payload.players);
          setPlayers(payload.players);
          addLog(`👥 플레이어 목록 업데이트: ${payload.players.length}명`);
        }
        
        // PLAYER_DEATH 처리 (플레이어 사망 알림)
        if (payload.type === 'PLAYER_DEATH') {
          const deathData = payload.data || {};
          const { userId, reason, scenario } = deathData;
          console.log('💀 플레이어 사망 알림:', { userId, reason, scenario });
          
          // 사망한 플레이어가 자신이면 isAlive false로 설정
          if (userId === selfId) {
            setIsAlive(false);
            addLog(`💀 당신이 사망했습니다! 원인: ${scenario}`);
          } else {
            addLog(`💀 ${userId}님이 사망했습니다! 원인: ${scenario}`);
          }
        }
      } catch (e) {
        console.error('공용 토픽 파싱 오류:', e);
      }
    });

    // 게임 종료
    client.subscribe(`/topic/room/${roomId}/game-end`, (message) => {
      try {
        const event = JSON.parse(message.body);
        setGameStatus('WAITING');
        addLog(`🏁 ${event.message}`);
        
        // 게임 종료 시 버튼 변경
        const startBtn = document.getElementById('startGameBtn');
        const stopBtn = document.getElementById('stopGameBtn');
        if (startBtn) startBtn.style.display = 'inline-block';
        if (stopBtn) stopBtn.style.display = 'none';
      } catch (e) {
        console.error('게임 종료 파싱 오류:', e);
      }
    });

    // 방장 변경
    client.subscribe(`/topic/room/${roomId}/host-changed`, (message) => {
      try {
        const event = JSON.parse(message.body);
        const currentUserId = sessionStorage.getItem('userId');
        if (event.newHostId === currentUserId) {
          setIsRoomOwner(true);
          addLog(`👑 당신이 새로운 방장이 되었습니다`);
        } else {
          addLog(`👑 ${event.newHostId}님이 새 방장이 되었습니다`);
        }
      } catch (e) {
        console.error('방장 변경 파싱 오류:', e);
      }
    });

    // 방 나가기 응답
    const userId = sessionStorage.getItem('userId');
    client.subscribe(`/topic/leave-response/${userId}`, (message) => {
      try {
        const response = JSON.parse(message.body);
        addLog(`👋 방 나가기 완료: ${JSON.stringify(response)}`);
      } catch (e) {
        console.error('응답 파싱 오류:', e);
      }
    });

    addLog('✅ 모든 방 토픽 구독 완료');
  };

  useEffect(() => {
    const initRoom = async () => {
      try {
        addLog('🔄 방 연결 중...');
        
        // 1. 방 참여 가능 여부 확인 (새로고침 시 이미 참가한 경우 true 반환)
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

    // 현재 로그인 사용자의 loginId를 최대한 확실히 구함 (user.loginId -> session 'loginId' -> JWT -> numeric userId)
    const getCurrentLoginId = () => {
      try {
        const user = JSON.parse(sessionStorage.getItem('user') || 'null');
        if (user && user.loginId) return user.loginId;
      } catch {}
      const storedLoginId = sessionStorage.getItem('loginId');
      if (storedLoginId) return storedLoginId;
      const token = sessionStorage.getItem('accessToken');
      if (token && token.split('.').length === 3) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          return payload.loginId || payload.sub || payload.preferred_username || payload.username || null;
        } catch {}
      }
      return sessionStorage.getItem('userId');
    };

    const selfId = getCurrentLoginId();
    setSelfIdState(selfId);

    console.log("🔗 WebSocket 연결 시작:", socketUrl);
    console.log("👤 자기 식별자(selfId):", selfId);
    addLog('🔗 WebSocket 연결 중...');

    const socket = new SockJS(socketUrl);
    let connectionTimeout;

    const handleConnectionFailure = async () => {
        addLog('❌ WebSocket 연결 실패');
        console.error('❌ WebSocket 연결 실패');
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
        console.log('✅ STOMP 프로토콜 연결 성공');
        addLog('✅ STOMP 연결 성공');

        // 1. 응답 토픽 구독 먼저 (publish 전에 구독해야 메시지 받음)
        console.log('📌 userId 확인:', selfId, 'sessionStorage:', sessionStorage.getItem('userId'));
        const responseDestination = `/topic/connect-response/${selfId}`;
        console.log(`📌 구독 시작: ${responseDestination}`);
        
        client.subscribe(responseDestination, (message) => {
          try {
            console.log('📩 응답 수신:', message.body);
            const response = JSON.parse(message.body);
            console.log('📩 파싱 완료:', response);
            addLog(`📩 방 응답: ${response.message}`);
            
            if (response.success) {
              addLog('✅ 방 입장 완료');
              // 방 토픽 구독 (selfId 전달)
              subscribeToRoomTopics(client, roomId, selfId);

              // 초기 플레이어 목록에 자기 자신 추가 (중복 방지)
              setPlayers((prev) => (selfId ? (prev.includes(selfId) ? prev : [...prev, selfId]) : prev));
            } else {
              addLog('❌ 방 연결 실패: ' + response.message);
            }
          } catch (e) {
            console.error('응답 파싱 오류:', e);
          }
        });

        // 2. 방 연결 요청 (test-websocket.html과 동일)
        console.log(`📤 /app/room/connect 발행`);
        
        client.publish({
          destination: `/app/room/connect`,
          body: JSON.stringify({
            roomId: roomId,
            password: roomPassword || null
          })
        });

        setStompClient(client);
      },
      onStompError: (frame) => {
        console.error('🔥 STOMP 오류:', frame.headers['message']);
        addLog('❌ STOMP 오류: ' + frame.headers['message']);
        handleConnectionFailure();
      },
    });

    client.beforeConnect = () => {
        const accessToken = sessionStorage.getItem('accessToken');
        console.log('🔐 Bearer 토큰 설정');
        client.connectHeaders = {
            Authorization: `Bearer ${accessToken}`
        };
    };

    console.log('🚀 WebSocket 활성화 중...');
    client.activate();

    connectionTimeout = setTimeout(() => {
        if (!client.connected) {
            console.error("⏱️ WebSocket 연결 타임아웃 (10초)");
            addLog('⏱️ 연결 타임아웃');
            handleConnectionFailure();
        }
    }, 10000);

    const handleBeforeUnload = () => {
        if (client && client.connected) {
             console.log("🔌 브라우저 종료 -> WS 해제");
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
    console.log('🎮 게임 시작 요청:', {
      roomId: roomId,
      connected: stompClient?.connected
    });
    
    if (!stompClient || !stompClient.connected) {
      console.error('❌ stompClient 연결 상태:', stompClient?.connected);
      alert('게임 서버에 연결되지 않았습니다');
      return;
    }
    
    addLog('🎮 게임 시작 요청 중...');
    const destination = `/app/rooms/start/${roomId}`;
    console.log('📤 게임 시작 발행:', destination);
    
    try {
      stompClient.publish({
        destination: destination,
        body: null
      });
      console.log('✅ 게임 시작 전송 성공');
    } catch (error) {
      console.error('❌ 게임 시작 전송 실패:', error);
      addLog('❌ 게임 시작 실패: ' + error.message);
    }
  };

  const stopGame = () => {
    console.log('🛑 게임 종료 요청:', {
      roomId: roomId,
      connected: stompClient?.connected
    });
    
    if (!stompClient || !stompClient.connected) {
      console.error('❌ stompClient 연결 상태:', stompClient?.connected);
      alert('게임 서버에 연결되지 않았습니다');
      return;
    }
    
    addLog('🛑 게임 종료 요청 중...');
    const destination = `/app/room/${roomId}/stop`;
    console.log('📤 게임 종료 발행:', destination);
    
    try {
      stompClient.publish({
        destination: destination,
        body: null
      });
      console.log('✅ 게임 종료 전송 성공');
    } catch (error) {
      console.error('❌ 게임 종료 전송 실패:', error);
      addLog('❌ 게임 종료 실패: ' + error.message);
    }
  };

  if (error) {
     return <div className="text-white text-center mt-20">Error loading room: {error}</div>;
  }

  if (!token) {
    return <div className="text-white text-center mt-20">Loading Room Environment...</div>;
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
        myRole={myRole}
        alienPartner={alienPartner}
        isAlive={isAlive}
        usedSkills={usedSkills}
        players={players}
        selfId={selfIdState}
        cctvResult={cctvResult}
        setCctvResult={setCctvResult}
        pirateResult={pirateResult}
        setPirateResult={setPirateResult}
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
  onStopGame,
  myRole,
  alienPartner,
  isAlive,
  usedSkills,
  players,
  selfId,
  cctvResult,
  setCctvResult,
  pirateResult,
  setPirateResult
}) {
  const [msg, setMsg] = useState('');
  const [selectedTarget, setSelectedTarget] = useState(null);

  const sendChat = () => {
    console.log('💬 채팅 전송 시도:', {
      msg: msg.trim(),
      connected: stompClient?.connected,
      roomId: roomId
    });
    
    if (!msg.trim()) {
      console.warn('⚠️ 메시지가 비어있음');
      return;
    }
    
    if (!stompClient) {
      console.error('❌ stompClient가 없음');
      alert('게임 서버에 연결되지 않았습니다.');
      return;
    }
    
    if (!stompClient.connected) {
      console.error('❌ WebSocket 연결 상태:', stompClient.connected);
      alert('게임 서버에 연결되지 않았습니다.');
      return;
    }
    
    const destination = `/app/room/${roomId}/chat`;
    console.log('📤 채팅 발행:', { destination, msg });
    
    try {
      stompClient.publish({
        destination: destination,
        body: JSON.stringify(msg)
      });
      console.log('✅ 채팅 전송 성공');
      setMsg('');
    } catch (error) {
      console.error('❌ 채팅 전송 실패:', error);
      alert('메시지 전송에 실패했습니다: ' + error.message);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChat();
    }
  };

  const useCCTV = () => {
    if (!selectedTarget) {
      alert('대상을 선택해주세요');
      return;
    }

    if (!stompClient || !stompClient.connected) {
      alert('게임 서버에 연결되지 않았습니다');
      return;
    }

    const destination = `/app/game/action/cctv/${roomId}`;
    console.log('📤 CCTV 능력 발행:', { destination, targetUserId: selectedTarget });
    stompClient.publish({
      destination: destination,
      body: JSON.stringify({ targetUserId: selectedTarget })
    });
    console.log('✅ CCTV 발행 전송 완료');

    setSelectedTarget(null);
  };

  const usePirate = () => {
    if (!selectedTarget) {
      alert('대상을 선택해주세요');
      return;
    }

    if (!stompClient || !stompClient.connected) {
      alert('게임 서버에 연결되지 않았습니다');
      return;
    }

    const destination = `/app/game/action/pirate/${roomId}`;
    console.log('📤 밀항자 총 쏘기 발행:', { destination, targetUserId: selectedTarget });
    stompClient.publish({
      destination: destination,
      body: JSON.stringify({ targetUserId: selectedTarget })
    });
    console.log('✅ 총 쏘기 발행 전송 완료');

    setSelectedTarget(null);
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div className="flex w-full h-full bg-black flex-col md:flex-row">
      {/* 왼쪽: LiveKit 영상 */}
      <div className="flex-1 relative bg-black min-h-0 md:min-h-full" style={{ backgroundColor: '#000000' }}>
        <VideoConference />
      </div>

      {/* 오른쪽: 게임 정보 + 채팅 + 로그 */}
      <div className="w-full md:w-96 bg-gray-950 border-t md:border-l md:border-t-0 border-gray-700 flex flex-col text-gray-100 overflow-hidden" style={{ backgroundColor: '#0f172a', color: '#f3f4f6' }}>
        
        {/* ========== 상단: 게임 상태 섹션 ========== */}
        <div className="bg-gray-800 border-b-2 border-gray-700 p-3 md:p-4 space-y-3 md:space-y-4 overflow-y-auto" style={{ maxHeight: '40vh', backgroundColor: '#1f2937', borderColor: '#374151' }}>
          
          {/* 게임 페이즈 */}
          <div>
            <div className="text-xs text-gray-400 uppercase font-bold mb-1">현재 상태</div>
            <div className="text-2xl md:text-3xl font-bold text-gray-100">
              {gamePhase === 'DAY' ? '☀️ 낮' : gamePhase === 'NIGHT' ? '🌙 밤' : gamePhase === 'DEFENSE' ? '⚔️ 방어' : '⏳ 대기 중'}
            </div>
            {gameStatus === 'PLAYING' && (
              <div className="text-xs text-gray-400 mt-2 space-y-1">
                <div>📊 턴: <span className="text-gray-100 font-bold">{currentTurn}</span></div>
                <div>👥 인원: <span className="text-gray-100 font-bold">{currentUsers}</span></div>
                {timerEnd && <div>⏱️ 종료: <span className="text-gray-100 font-bold">{formatTime(timerEnd)}</span></div>}
              </div>
            )}
          </div>

          {/* 역할 정보 */}
          {myRole && (
            <div className="bg-indigo-950 border border-indigo-600 rounded-lg p-3 space-y-2" style={{ backgroundColor: '#3730a3', borderColor: '#6366f1' }}>
              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-400 uppercase font-bold">내 역할</div>
                <div className="text-2xl md:text-3xl">
                  {myRole === 'ALIEN' ? '👽' : myRole === 'HUMAN' ? '👤' : myRole === 'SYSTEM_ENGINEER' ? '🔧' : myRole === 'VIDEO_ENGINEER' ? '📹' : '🤫'}
                </div>
              </div>
              <div className="text-lg md:text-xl font-bold text-gray-100">{myRole}</div>
              <div className={`text-sm font-bold ${isAlive ? 'text-green-400' : 'text-red-400'}`}>
                {isAlive ? '✅ 생존 중' : '💀 사망'}
              </div>
              {myRole === 'ALIEN' && alienPartner && (
                <div className="text-xs bg-indigo-900 p-2 rounded border border-indigo-500">
                  <div className="text-gray-300">같은 외계인</div>
                  <div className="text-yellow-300 font-bold">{alienPartner}</div>
                </div>
              )}
            </div>
          )}

          {/* 밀항자 총 쏘기 능력 */}
          {myRole === 'PIRATE' && (
            <div className="space-y-2">
              <div className="bg-red-950 border border-red-600 rounded-lg p-3 space-y-2" style={{ backgroundColor: '#7f1d1d', borderColor: '#dc2626' }}>
                <div className="text-xs text-gray-400 uppercase font-bold">🔫 총 쏘기 능력</div>
                
                {/* 상태 표시 */}
                <div className="flex gap-2 text-xs flex-wrap">
                  <div className={`px-2 py-1 rounded ${gamePhase === 'DAY' ? 'bg-red-600 text-white' : 'bg-gray-700 text-gray-400'}`}>
                    {gamePhase === 'DAY' ? '☀️ 낮 (사용가능)' : '🌙 밤 (불가)'}
                  </div>
                  <div className={`px-2 py-1 rounded ${usedSkills?.pirate ? 'bg-gray-700 text-gray-400' : 'bg-green-700 text-green-100'}`}>
                    {usedSkills?.pirate ? '✅ 사용완료' : '⭕ 사용가능'}
                  </div>
                </div>

                {/* 대상 선택 */}
                <select
                  value={selectedTarget || ''}
                  onChange={(e) => setSelectedTarget(e.target.value || null)}
                  disabled={gamePhase !== 'DAY' || usedSkills?.pirate}
                  className="w-full p-2 text-sm bg-gray-700 border border-gray-600 rounded disabled:opacity-50 disabled:cursor-not-allowed text-gray-100"
                >
                  <option value="">🎯 대상 선택</option>
                  {Array.isArray(players) && players
                    .filter((id) => id && id !== selfId)
                    .map((id) => (
                      <option key={id} value={id}>{id}</option>
                    ))}
                </select>

                {/* 실행 버튼 */}
                <button
                  onClick={usePirate}
                  disabled={gamePhase !== 'DAY' || usedSkills?.pirate || !selectedTarget}
                  className={`w-full py-2 rounded font-bold text-sm transition ${
                    gamePhase === 'DAY' && !usedSkills?.pirate && selectedTarget
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  🔫 총 쏘기
                </button>
              </div>

              {/* 총 쏘기 결과 */}
              {pirateResult && (
                <div className="bg-red-950 border-2 border-red-500 rounded-lg p-3 space-y-2 animate-pulse" style={{ backgroundColor: '#450a0a', borderColor: '#ef4444' }}>
                  <div className="text-sm font-bold text-gray-100">🔫 총 쏘기 완료</div>
                  <div className="bg-red-900 p-3 rounded text-center" style={{ backgroundColor: '#7f1d1d' }}>
                    <div className="text-sm text-gray-300">{pirateResult.targetUserId}</div>
                    <div className="text-2xl font-bold mt-1 text-red-300">
                      💥 공격 성공!
                    </div>
                  </div>
                  <button
                    onClick={() => setPirateResult(null)}
                    className="w-full text-xs bg-gray-600 hover:bg-gray-700 py-2 rounded transition text-gray-100"
                  >
                    닫기
                  </button>
                </div>
              )}
            </div>
          )}

          {/* CCTV 능력 */}
          {myRole === 'VIDEO_ENGINEER' && (
            <div className="space-y-2">
              <div className="bg-blue-950 border border-blue-600 rounded-lg p-3 space-y-2" style={{ backgroundColor: '#1e3a8a', borderColor: '#3b82f6' }}>
                <div className="text-xs text-gray-400 uppercase font-bold">📹 CCTV 능력</div>
                
                {/* 상태 표시 */}
                <div className="flex gap-2 text-xs flex-wrap">
                  <div className={`px-2 py-1 rounded ${gamePhase === 'NIGHT' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-400'}`}>
                    {gamePhase === 'NIGHT' ? '🌙 밤 (사용가능)' : '☀️ 낮 (불가)'}
                  </div>
                  <div className={`px-2 py-1 rounded ${usedSkills?.cctv ? 'bg-gray-700 text-gray-400' : 'bg-green-700 text-green-100'}`}>
                    {usedSkills?.cctv ? '✅ 사용완료' : '⭕ 사용가능'}
                  </div>
                </div>

                {/* 대상 선택 */}
                <select
                  value={selectedTarget || ''}
                  onChange={(e) => setSelectedTarget(e.target.value || null)}
                  disabled={gamePhase !== 'NIGHT' || usedSkills?.cctv}
                  className="w-full p-2 text-sm bg-gray-700 border border-gray-600 rounded disabled:opacity-50 disabled:cursor-not-allowed text-gray-100"
                >
                  <option value="">👥 대상 선택</option>
                  {Array.isArray(players) && players
                    .filter((id) => id && id !== selfId)
                    .map((id) => (
                      <option key={id} value={id}>{id}</option>
                    ))}
                </select>

                {/* 실행 버튼 */}
                <button
                  onClick={useCCTV}
                  disabled={gamePhase !== 'NIGHT' || usedSkills?.cctv || !selectedTarget}
                  className={`w-full py-2 rounded font-bold text-sm transition ${
                    gamePhase === 'NIGHT' && !usedSkills?.cctv && selectedTarget
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  📹 CCTV 실행
                </button>
              </div>

              {/* CCTV 결과 */}
              {cctvResult && (
                <div className="bg-green-950 border-2 border-green-500 rounded-lg p-3 space-y-2 animate-pulse" style={{ backgroundColor: '#052e16', borderColor: '#22c55e' }}>
                  <div className="text-sm font-bold text-gray-100">🎥 CCTV 결과</div>
                  <div className="bg-green-900 p-3 rounded text-center" style={{ backgroundColor: '#14532d' }}>
                    <div className="text-sm text-gray-300">{cctvResult.targetUserId}</div>
                    <div className={`text-2xl font-bold mt-1 ${cctvResult.isAlien ? 'text-red-400' : 'text-emerald-300'}`}>
                      {cctvResult.result}
                    </div>
                  </div>
                  <button
                    onClick={() => setCctvResult(null)}
                    className="w-full text-xs bg-gray-600 hover:bg-gray-700 py-2 rounded transition text-gray-100"
                  >
                    닫기
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 방장 버튼 */}
          {isRoomOwner && gameStatus !== 'PLAYING' && (
            <button
              id="startGameBtn"
              onClick={onStartGame}
              className="w-full py-2 md:py-3 rounded font-bold text-white bg-green-600 hover:bg-green-700 transition text-sm md:text-base"
            >
              🎮 게임 시작
            </button>
          )}

          {isRoomOwner && gameStatus === 'PLAYING' && (
            <button
              id="stopGameBtn"
              onClick={onStopGame}
              className="w-full py-2 md:py-3 rounded font-bold text-white bg-red-600 hover:bg-red-700 transition text-sm md:text-base"
            >
              🛑 게임 종료
            </button>
          )}

          {/* 나가기 버튼 */}
          <button
            onClick={onLeave}
            className="w-full py-2 bg-gray-700 hover:bg-gray-600 rounded font-bold text-sm transition text-gray-100"
          >
            👋 방 나가기
          </button>
        </div>

        {/* ========== 중단: 채팅 섹션 ========== */}
        <div className="flex-1 flex flex-col bg-gray-850 border-b border-gray-700 min-h-0" style={{ minHeight: 'calc(33.33% - 2px)' }}>
          <div className="px-3 md:px-4 py-2 md:py-3 font-bold text-xs md:text-sm border-b border-gray-700 bg-gray-800 text-gray-100 flex-shrink-0" style={{ backgroundColor: '#1f2937', borderColor: '#374151' }}>
            💬 채팅
          </div>
          <div className="flex-1 overflow-y-auto p-2 md:p-3 space-y-2" style={{ minHeight: 0 }}>
            {logs.filter(log => log.startsWith('💬')).map((log, i) => (
              <div key={i} className="text-xs md:text-sm bg-gray-700 p-2 rounded text-gray-100">
                {log.replace('💬 ', '')}
              </div>
            ))}
          </div>
          <div className="p-2 md:p-3 border-t border-gray-700 bg-gray-800 space-y-2 flex-shrink-0" style={{ backgroundColor: '#1f2937', borderColor: '#374151' }}>
            <input
              type="text"
              placeholder="메시지 입력..."
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full p-2 rounded bg-gray-700 border border-gray-600 text-xs md:text-sm focus:outline-none text-gray-100"
            />
            <button
              onClick={sendChat}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 rounded font-bold text-xs md:text-sm transition text-white"
            >
              전송
            </button>
          </div>
        </div>

        {/* ========== 하단: 로그 섹션 ========== */}
        <div className="flex-1 flex flex-col bg-gray-850 border-t border-gray-700 min-h-0" style={{ minHeight: 'calc(33.33% - 2px)' }}>
          <div className="px-3 md:px-4 py-2 md:py-3 font-bold text-xs md:text-sm border-b border-gray-700 bg-gray-800 text-gray-100 flex-shrink-0" style={{ backgroundColor: '#1f2937', borderColor: '#374151' }}>
            📜 게임 로그
          </div>
          <div className="flex-1 overflow-y-auto p-2 md:p-3 space-y-1" style={{ minHeight: 0 }}>
            {logs.map((log, i) => (
              <div key={i} className="text-xs text-gray-400 font-mono whitespace-pre-wrap break-words">
                {log}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
