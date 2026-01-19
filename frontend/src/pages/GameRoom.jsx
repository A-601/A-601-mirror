import React, { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import {
  LiveKitRoom,
  VideoConference,
  useChat,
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

  useEffect(() => {
    const initRoom = async () => {
      try {
        // 1. 방 참여 가능 여부 확인
        const checkRes = await api.get(`/rooms/check/${roomId}`);
        if (!checkRes.data.canJoin) {
            alert("이미 참여 인원이 가득 찼거나 입장이 불가능한 방입니다.");
            navigate('/rooms');
            return;
        }

        // 2. 방 참가 요청 (토큰 발급)
        const res = await api.post(`/room/join/${roomId}`, { 
            password: roomPassword 
        });

        // Backend returns 200 OK even for errors like "Full Room", with message in body
        if (!res.data.token) {
             throw new Error(res.data.message || "입장 실패");
        }
        
        const { token, liveKitUrl } = res.data;
        setToken(token);
        setLiveKitUrl(liveKitUrl);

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

    // VITE_API_URL이 정의되어 있으면 사용, 없으면 빈 문자열(상대 경로) 사용
    // Proxy가 설정되어 있다면 '/ws-stomp'로 충분함
    // 만약 절대 경로가 필요하다면 'http://localhost:8080/ws-stomp'가 되어야 함 ('/api' 아님)
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080';
    const socketUrl = `${baseUrl.replace('/api', '')}/ws-stomp`;
    
    console.log("Connecting to WS:", socketUrl);

    const socket = new SockJS(socketUrl);
    let connectionTimeout;

    const handleConnectionFailure = async () => {
        alert("게임 서버 연결에 실패했습니다. (시간 초과 또는 토큰 만료)");
        try {
            await api.post(`/room/leave/${roomId}`);
        } catch (error) {
            console.error(error);
        }
        navigate('/rooms');
    };

    const stompClient = new Client({
      webSocketFactory: () => socket,
      connectHeaders: {
        Authorization: `Bearer ${sessionStorage.getItem('accessToken')}`
      },
      onConnect: () => {
        clearTimeout(connectionTimeout); // 연결 성공 시 타임아웃 해제
        console.log('Connected to WS for room tracking');
        // Subscribe to room updates (updates mapping in backend session)
        stompClient.subscribe(`/sub/room/${roomId}`, (message) => {
            // Optional: Handle room updates like user count change
        });
      },
      onStompError: (frame) => {
        console.error('Broker reported error: ' + frame.headers['message']);
        console.error('Additional details: ' + frame.body);
        handleConnectionFailure();
      },
    });

    // 재연결 시마다 토큰을 갱신해서 가져오도록 설정
    stompClient.beforeConnect = () => {
        const token = sessionStorage.getItem('accessToken');
        stompClient.connectHeaders = {
            Authorization: `Bearer ${token}`
        };
    };

    stompClient.activate();

    // 10초 내에 연결 안 되면 에러 처리 및 퇴장
    connectionTimeout = setTimeout(() => {
        if (!stompClient.connected) {
            console.error("WebSocket Connection Timeout");
            handleConnectionFailure();
        }
    }, 10000);

    // Browser Close Detection: Explicitly Deactivate WS
    const handleBeforeUnload = () => {
        if (stompClient && stompClient.connected) {
             console.log("Browser closing -> Disconnecting WS");
             stompClient.deactivate();
        }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearTimeout(connectionTimeout);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      stompClient.deactivate();
    };
  }, [token, roomId]); // Only run when token (joined successfully) and roomId are available

  const onLeave = async () => {
    try {
      if (token) {
         await api.post(`/room/leave/${roomId}`);
      }
    } catch (err) {
      console.error("Error leaving room:", err);
    }
    navigate('/rooms');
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
      <GameContent roomId={roomId} onLeave={onLeave} />
    </LiveKitRoom>
  );
}

function GameContent({ roomId, onLeave }) {
  const { send, chatMessages, isSending } = useChat();
  const [msg, setMsg] = useState('');

  const handleSend = async () => {
    if (msg.trim()) {
      await send(msg);
      setMsg('');
    }
  };

  return (
    <>
      <div className="flex-1 relative">
        <VideoConference />
      </div>
    </>
  );
}
