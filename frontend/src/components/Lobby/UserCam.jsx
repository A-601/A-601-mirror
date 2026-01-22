// src/components/Lobby/UserCam.jsx
import { memo, useRef, useEffect } from 'react';
import { Card } from 'antd';
import { createStyles } from 'antd-style';
import { MicOff, Mic } from 'lucide-react';
import { useIsSpeaking, useTrackMutedIndicator } from '@livekit/components-react';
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
    return new URL(`../../assets/${id}.png`, import.meta.url).href;
  } catch {
    return new URL(`../../assets/1.png`, import.meta.url).href;
  }
};

const UserCam = memo(({ participant, isSelected, onClick }) => {
  const { styles, cx } = useStyles();
  const videoRef = useRef(null);
  const audioRef = useRef(null);

  const isSpeaking = useIsSpeaking(participant);
  const { isMuted } = useTrackMutedIndicator({
    participant,
    source: Track.Source.Microphone,
  });

  const profileImageId = participant?.metadata ? 
  JSON.parse(participant.metadata)?.profile_image_id || 1 : 1;
  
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
      // console.log 제거
    } else {
      setTimeout(attachVideo, 500);
    }
  };

  attachVideo();

  return () => {
    mounted = false;
    const videoTrack = participant.videoTrackPublications.values().next().value;
    if (videoTrack?.track && videoElement) {
      videoTrack.track.detach(videoElement);
    }
  };
}, [participant, nickname]);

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
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={isLocal}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              backgroundColor: '#000',
            }}
          />

          <div
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              background: isMuted ? 'rgba(255, 0, 0, 0.8)' : 'rgba(0, 255, 0, 0.8)',
              borderRadius: 4,
              padding: '4px 6px',
              display: 'flex',
              alignItems: 'center',
              zIndex: 10,
            }}
          >
            {isMuted ? <MicOff size={14} color="#fff" /> : <Mic size={14} color="#fff" />}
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

          {isSpeaking && (
            <div
              style={{
                position: 'absolute',
                bottom: 8,
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'rgba(0, 255, 0, 0.8)',
                borderRadius: 4,
                padding: '4px 8px',
                fontSize: 11,
                color: '#fff',
                fontWeight: 'bold',
                zIndex: 10,
              }}
            >
              🎤 말하는 중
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