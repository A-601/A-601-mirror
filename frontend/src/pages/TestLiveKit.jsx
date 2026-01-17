import React, { useState, useEffect, useRef } from 'react';
import {
  LiveKitRoom,
  VideoConference,
} from '@livekit/components-react';
import '@livekit/components-styles';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

// CSS for Fullscreen
const pageStyle = {
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111',
    color: 'white',
};

export default function TestLiveKit() {
  const [roomName, setRoomName] = useState('test-room');
  const [loginId, setLoginId] = useState('test1'); 
  const [password, setPassword] = useState('1234'); 
  const [roomPassword, setRoomPassword] = useState(''); 
  const [token, setToken] = useState('');
  const [liveKitUrl, setLiveKitUrl] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [logs, setLogs] = useState([]);

  // Chat
  const [chatMsg, setChatMsg] = useState('');
  const [stompClient, setStompClient] = useState(null);

  const addLog = (msg) => setLogs((prev) => [...prev, msg]);

  // WebSocket Connection
  const connectWebSocket = (roomId) => {
    const socket = new SockJS('http://localhost:8080/ws-stomp');
    const client = new Client({
      webSocketFactory: () => socket,
      connectHeaders: {
        Authorization: `Bearer ${sessionStorage.getItem('accessToken')}`,
      },
      debug: (str) => {
        // console.log(str); 
      },
      onConnect: () => {
        addLog('🔗 WebSocket Connected (/ws-stomp)');

        // Subscribe to Room Chat
        client.subscribe(`/sub/room/${roomId}`, (message) => {
          const body = JSON.parse(message.body);
          addLog(`💬 [${body.userId}] ${body.msg}`);
        });
      },
      onStompError: (frame) => {
        console.error('Broker reported error: ' + frame.headers['message']);
        console.error('Additional details: ' + frame.body);
      },
    });

    client.beforeConnect = () => {
        client.connectHeaders = {
            Authorization: `Bearer ${sessionStorage.getItem('accessToken')}`,
        };
    };

    client.activate();
    setStompClient(client);
  };

  const sendChat = () => {
    if (stompClient && stompClient.connected) {
      stompClient.publish({
        destination: '/pub/chat/message',
        body: JSON.stringify({
          roomId: roomName,
          message: chatMsg
        }),
      });
      setChatMsg('');
    } else {
      addLog('⚠️ WebSocket not connected');
    }
  };

  const joinRoom = async () => {
    try {
      addLog('🚀 로그인 시도 중...');
      
      // 1. 로그인 (JWT 발급)
      const loginRes = await fetch('http://localhost:8080/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId, password }),
      });

      if (!loginRes.ok) throw new Error('로그인 실패');
      const loginData = await loginRes.json();
      const accessToken = loginData.accessToken;
      addLog('✅ 로그인 성공! Access Token 획득');

      // 2. 방 참가 (LiveKit 토큰 발급)
      addLog(`🚪 방(${roomName}) 참가 요청 중...`);
      const joinRes = await fetch(`http://localhost:8080/api/room/join/${roomName}`, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ password: roomPassword }), 
      });

      if (!joinRes.ok) {
        const err = await joinRes.json();
        throw new Error(err.message || '방 참가 실패');
      }

      const joinData = await joinRes.json();
      
      if (joinData.token) {
          setToken(joinData.token);
          setLiveKitUrl(joinData.liveKitUrl);
          setIsConnected(true);
          addLog('🎉 LiveKit 연결 정보 획득 완료!');

          // 3. WebSocket 연결
          connectWebSocket(roomName);

      } else {
          addLog(`⚠️ ${joinData.message}`);
          alert(joinData.message);
      }

    } catch (error) {
      console.error(error);
      addLog(`❌ 에러: ${error.message}`);
      alert(`Error: ${error.message}`);
    }
  };

  const onDisconnected = () => {
    setIsConnected(false);
    setToken('');
    if (stompClient) stompClient.deactivate();
    addLog('🔌 연결 종료됨');
  };

  if (!isConnected) {
    return (
      <div style={pageStyle}>
        <h1>🎥 LiveKit + Chat Test</h1>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '300px' }}>
          <div style={{textAlign: 'left', fontSize: '12px', color: '#aaa'}}>
             Dev Note: 초기 데이터 (test1 / test1234) 사용 가능
          </div>
          <input
            type='text'
            placeholder='Login ID'
            value={loginId}
            onChange={(e) => setLoginId(e.target.value)}
            style={{ padding: '10px' }}
          />
          <input
            type='password'
            placeholder='Password'
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: '10px' }}
          />
          <hr style={{width: '100%', borderColor: '#333'}}/>
          <input
            type='text'
            placeholder='Room Name'
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            style={{ padding: '10px' }}
          />
          <input
            type='password'
            placeholder='Room Password (Optional)'
            value={roomPassword}
            onChange={(e) => setRoomPassword(e.target.value)}
            style={{ padding: '10px' }}
          />
          <button onClick={joinRoom} style={{ padding: '10px', fontWeight: 'bold', cursor: 'pointer' }}>
            입장하기 (Login + Join)
          </button>
        </div>
        
        <div style={{ marginTop: '20px', padding: '10px', background: '#222', width: '80%', borderRadius: '5px' }}>
            <h3>📜 Logs</h3>
            {logs.map((log, i) => (
                <div key={i} style={{ borderBottom: '1px solid #333', padding: '2px' }}>{log}</div>
            ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      {/* 왼쪽: LiveKit 화상 */}
      <div style={{ flex: 3 }}>
        <LiveKitRoom
          video={true}
          audio={true}
          token={token}
          serverUrl={liveKitUrl}
          connect={true}
          onDisconnected={onDisconnected}
          style={{ height: '100vh' }}
        >
          <VideoConference />
        </LiveKitRoom>
      </div>

      
    </div>
  );
}
