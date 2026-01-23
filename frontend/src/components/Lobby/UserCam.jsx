// src/components/Lobby/UserCam.jsx
import { memo, useRef, useEffect, useMemo } from 'react';
import { Card } from 'antd';
import { createStyles } from 'antd-style';
import { MicOff, Mic, VideoOff, Video } from 'lucide-react';
import { useIsRecording, useIsSpeaking, useTrackMutedIndicator } from '@livekit/components-react';
import { Track } from 'livekit-client';

const useStyles = createStyles(() => ({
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
  speaking: {
    borderColor: '#00FF00',
    boxShadow: '0 4px 20px rgba(0, 255, 0, 0.7)',
  },
}));

const getProfileImageById = (id) => {
  try {
    return new URL(`../../assets/${id}.webp`, import.meta.url).href;
  } catch {
    return new URL(`../../assets/1.webp`, import.meta.url).href;
  }
};

const UserCam = memo(({ participant, isSelected, onClick }) => {
  const { styles, cx } = useStyles();
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  
  //음성
  const isSpeaking = useIsSpeaking(participant);
  const { isMuted: isAudioMuted } = useTrackMutedIndicator({
    participant,
    source: Track.Source.Microphone,
  });

  ///비디오
  const {isMuted: isVideoMuted}=useTrackMutedIndicator({
    participant,
    source: Track.Source.Camera,
  })

  const isAudioOn = !isAudioMuted;
  const isVideoOn = !isVideoMuted;
  
  // metadata에서 profile_image_id 가져오기
  const profileImageId = useMemo(() => {
    if (participant?.metadata) {
      try {
        const metadata = JSON.parse(participant.metadata);
        return metadata?.profile_image_id || 1;
      } catch {
        return 1;
      }
    }
    return 1;
  }, [participant?.metadata]);
  
  const profileImageSrc = getProfileImageById(profileImageId);

  const isLocal = participant?.isLocal ?? false;
  const nickname = participant?.identity || '알 수 없음';

useEffect(() => {
  if (!participant || !videoRef.current) return;

  let mounted = true;
  const videoElement = videoRef.current;

  const attachVideo = async () => {
    await new Promise(resolve => setTimeout(resolve, 100));
    
    if (!mounted) return;

    const videoTrack = participant.videoTrackPublications.values().next().value;
    
    if (videoTrack?.track && videoElement) {
      videoTrack.track.attach(videoElement);
      console.log('📹 Video attached for', nickname);
    } else {
      setTimeout(attachVideo, 500);
    }
  };

  // 비디오가 켜져있을 때만 attach 시도
  if (!isVideoMuted) {
    attachVideo();
  }

  return () => {
    mounted = false;
    const videoTrack = participant.videoTrackPublications.values().next().value;
    if (videoTrack?.track && videoElement) {
      videoTrack.track.detach(videoElement);
      console.log('📹 Video detached for', nickname);
    }
  };
}, [participant, nickname, isVideoMuted]); // isVideoMuted 추가!

  // ⭐ 오디오 트랙 attach (원격만)
  useEffect(() => {
    if (!participant || isLocal || !audioRef.current) return;

    const audioElement = audioRef.current;
    const audioTrack = participant.audioTrackPublications.values().next().value;

    if (audioTrack?.track) {
      audioTrack.track.attach(audioElement);
      console.log('🎤 Audio attached for', nickname);
    }

    return () => {
      if (audioTrack?.track) {
        audioTrack.track.detach(audioElement);
      }
    };
  }, [participant, isLocal, nickname]);

  if (!participant) return null;

  return (
    <>
      {!isLocal && <audio ref={audioRef} autoPlay playsInline />}

      <Card
        className={cx(
          styles.root,
          isSelected && styles.selected,
          isSpeaking && styles.speaking
        )}
        styles={{
          body: {
            padding: 0,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
          },
        }}
        onClick={onClick}
        hoverable
      >
        <div
          style={{
            flex: 1,
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)',
          }}
        >
          {/* 비디오가 켜져 있을 때만 video 태그 표시 */}
          {!isVideoMuted && (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted={isLocal}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                backgroundColor: '#000',
              }}
            />
          )}
          
          {/* 비디오가 꺼져 있을 때 프로필 이미지 표시 */}
          {isVideoMuted && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'radial-gradient(circle, #1a1a2e 0%, #000 100%)',
              }}
            >
              <img
                src={profileImageSrc}
                alt="profile"
                style={{
                  width: '110px',
                  height: '110px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '3px solid rgba(255, 0, 0, 0.4)',
                  boxShadow: '0 0 30px rgba(255, 0, 0, 0.2)',
                }}
              />
            </div>
          )}

          <div
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              background: isVideoMuted ? 'rgba(255, 0, 0, 0.8)' : 'rgba(0, 255, 0, 0.8)',
              borderRadius: 4,
              padding: '4px 6px',
              display: 'flex',
              alignItems: 'center',
              zIndex: 10,
            }}
          >
            {isVideoMuted ? (
              <VideoOff size={14} color="#fff" />
            ) : (
              <Video size={14} color="#fff" />
            )}
          </div>

          {isLocal && (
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
                fontWeight: 'bold',
                zIndex: 10,
              }}
            >
              나
            </div>
          )}
        </div>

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
});

UserCam.displayName = 'UserCam';

export default UserCam;