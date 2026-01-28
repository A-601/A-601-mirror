import { useEffect, useRef } from 'react'
import { Room, RoomEvent, Track } from 'livekit-client'
import { useRoomStore } from '../store'

/**
 * LiveKit 연결 및 관리 훅
 * @param {string} liveKitUrl - LiveKit 서버 URL (wss://도메인:8880)
 * @param {string} liveKitToken - LiveKit JWT 토큰
*/
export const useLiveKit = (liveKitUrl, liveKitToken) => {
    const roomRef = useRef(null)
    
    const {
        setRoom,
        setParticipants,
        setConnected,
        setError,
        isAudioEnabled,
        setAudioEnabled,
    } = useRoomStore()
    
    // ==================== Room 이벤트 리스너 ====================
    const setupRoomListeners = (room) => {
       
        room.on(RoomEvent.SignalConnected, () => {
            // console.log('📡 Signal Connected');

            setTimeout(() => {
            if (room.engine) {
                // console.log('🔧 Setting up engine listeners');
                
                room.engine.on('connectionstatechange', (state) => {
                    // console.log('🔌 Connection State:', state);
                });

                room.engine.on('iceconnectionstatechange', (state) => {
                    // console.log('🧊 ICE Connection State:', state);
                });

                room.engine.on('icecandidateerror', (event) => {
                    console.error('❌ ICE Candidate Error:', event);
                });
            } else {
                // console.log('⚠️ Engine still not available');
            }
        }, 100);

        });

        
        room.on(RoomEvent.Connected, () => {
            // console.log('✅ Room Connected');
        });

        
        room.engine?.on('connectionstatechange', (state) => {
            // console.log('🔌 Connection State:', state);
        });

        room.engine?.on('iceconnectionstatechange', (state) => {
            // console.log('🧊 ICE Connection State:', state);
        });

        room.engin?.on('icecandidateerror', (event) => {
            // console.error('❌ ICE Candidate Error:', event);
        });

        // 참가자 입장
        room.on(RoomEvent.ParticipantConnected, (participant) => {
            // console.log('👤 Participant joined:', participant.identity)
            updateParticipants(room)
        })
        
        // 참가자 퇴장
        room.on(RoomEvent.ParticipantDisconnected, (participant) => {
            // console.log(' Participant left:', participant.identity)
            updateParticipants(room)
        })
        
        // 트랙 발행됨 (누군가 마이크 켬)
        room.on(RoomEvent.TrackPublished, (publication, participant) => {
            // console.log(` ${participant.identity} published ${publication.kind} track`)
        })
        
        // 트랙 구독 (다른 사람 오디오 수신)
        room.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
            if (track.kind === Track.Kind.Audio) {
                // console.log(`🎤 Audio track from ${participant.identity}`)
                // 오디오는 자동으로 재생됨 (PlayerCard에서 attach)
            }
        })
        
        // 트랙 구독 해제
        room.on(RoomEvent.TrackUnsubscribed, (track, publication, participant) => {
            // console.log(` ${participant.identity} unsubscribed ${track.kind}`)
        })
        
        // 트랙 음소거 상태 변경
        room.on(RoomEvent.TrackMuted, (publication, participant) => {
            // console.log(` ${participant.identity} muted ${publication.kind}`)
        })
        
        room.on(RoomEvent.TrackUnmuted, (publication, participant) => {
            // console.log(` ${participant.identity} unmuted ${publication.kind}`)
        })
        
        // 연결 끊김
        room.on(RoomEvent.Disconnected, (reason) => {
            // console.log(' Disconnected from room:', reason)
            setConnected(false)
        })
        
        // 재연결 시도
        room.on(RoomEvent.Reconnecting, () => {
            // console.log(' Reconnecting to room...')
        })
        
        // 재연결 성공
        room.on(RoomEvent.Reconnected, () => {
            // console.log(' Reconnected to room')
            setConnected(true)
        })
        
        // 연결 품질 변경 (네트워크 상태)
        room.on(RoomEvent.ConnectionQualityChanged, (quality, participant) => {
            // console.log(` Connection quality for ${participant.identity}: ${quality}`)
        })
    }

    // ==================== 참가자 목록 업데이트 ====================
    const updateParticipants = (room) => {
      const participantsMap = new Map()
    
      // 로컬 참가자 추가 (나 자신)
      participantsMap.set(
        room.localParticipant.identity,
        room.localParticipant
      )
    
      // 원격 참가자 추가 (다른 사람들)
      room.remoteParticipants.forEach((participant) => {
        participantsMap.set(participant.identity, participant)
      })
    
      setParticipants(participantsMap)
    //   console.log(`👥 Total participants: ${participantsMap.size}`)
    }

    useEffect(() => {
        // URL이나 토큰이 없으면 연결하지 않음
        if (!liveKitUrl || !liveKitToken) {
            // console.log('⚠️ LiveKit URL 또는 Token이 없습니다.')
            return
        }

        let isMounted=true
        
        const connectToLiveKit = async () => {
            try {
                // console.log('🔌 Connecting to LiveKit:', liveKitUrl)
                
                // LiveKit Room 생성
                const room = new Room({
                    // 네트워크 상태에 따라 비트레이트 자동 조절
                    adaptiveStream: true,
                    // 동적 브로드캐스트 (네트워크 절약)
                    dynacast: true,
                    // 오디오 설정
                    audioCaptureDefaults: {
                        autoGainControl: true,      // 자동 음량 조절
                        echoCancellation: true,      // 에코 제거
                        noiseSuppression: true,      // 노이즈 억제
                    },
                    videoCaptureDefaults: {
                        resolution: { width: 640, height: 480 }, // ✅ 480p
                        frameRate: 24,                            // ✅ 24fps (부하 감소)
                    },

                    // 📡 퍼블리시 인코딩 (업로드 품질 제한)
                    publishDefaults: {
                        simulcast: true,

                        videoEncoding: {
                        maxBitrate: 700_000,   // ✅ 700kbps (720p 대비 약 50% ↓)
                        maxFramerate: 24,
                        },

                        // simulcast 레이어 (서버/네트워크 부하 최소화)
                        videoSimulcastLayers: [
                        {
                            width: 320,
                            height: 180,
                            maxBitrate: 150_000,
                            maxFramerate: 15,
                        },
                        {
                            width: 640,
                            height: 480,
                            maxBitrate: 700_000,
                            maxFramerate: 24,
                        },
                        ],
                    },
                    rtcConfig: {
                        iceServers: [
                        { urls: 'stun:stun.l.google.com:19302' },
                        { urls: 'stun:stun1.l.google.com:19302' },
                        ],
                        iceTransportPolicy: 'all',    
                        bundlePolicy: 'max-bundle', 
                    },

    })
    
        roomRef.current = room

        // 이벤트 리스너 등록
        setupRoomListeners(room)

        // LiveKit 서버 연결
        await room.connect(liveKitUrl, liveKitToken)

        if (!isMounted) {
        // console.log('⚠️ Component unmounted, disconnecting')
        room.disconnect()
        return
        }

        // console.log('✅ LiveKit Connected')

        // 마이크 활성화 (카메라는 사용 안 함)
        await room.localParticipant.setMicrophoneEnabled(true)
        // console.log('🎤 Microphone enabled')

        // Zustand에 저장
        setRoom(room)
        setConnected(true)
        setError(null)

        // 초기 참가자 목록 업데이트
        updateParticipants(room)

      } catch (err) {
        if (!isMounted) {
        // console.log('⚠️ Component unmounted during connection')
        return
        }

        console.error('❌ LiveKit Connection Error:', err)
        setError('음성 연결 실패: ' + err.message)
        setConnected(false)
      }
    }

    connectToLiveKit()

    // Cleanup: 컴포넌트 언마운트 시 연결 해제
    return () => {
        isMounted=false
        if (roomRef.current) {
            // console.log('🔌 Disconnecting from LiveKit')
            roomRef.current.disconnect()
            roomRef.current = null
        }
    }
  }, [liveKitUrl, liveKitToken])


  // ==================== 마이크 토글 함수 ====================
  const toggleMicrophone = async () => {
    const room = useRoomStore.getState().room
    if (room) {
      const newState = !isAudioEnabled
      await room.localParticipant.setMicrophoneEnabled(newState)
      setAudioEnabled(newState)
    //   console.log(`🎤 Microphone ${newState ? 'enabled' : 'disabled'}`)
    }
  }

  return {
    toggleMicrophone,
  }
}