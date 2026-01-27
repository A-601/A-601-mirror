// src/components/Lobby/UserCam.jsx
import { useIsSpeaking, useTrackMutedIndicator } from '@livekit/components-react'
import { Card } from 'antd'
import { createStyles } from 'antd-style'
import { Track } from 'livekit-client'
import { Video, VideoOff } from 'lucide-react'
import { memo, useCallback, useEffect, useMemo, useRef } from 'react'

const useStyles = createStyles(() => ({
  root: {
    width: '100%',
    height: '100%',
    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
    borderRadius: 8,
    boxShadow: '0px 0px 50px #7a0606',
    border: '2px solid #FF0000',
    transition: 'all 0.3s',
    overflow: 'hidden',
    '&:hover': {
      borderColor: '#ff4444',  // hover는 살짝 밝은 빨강으로 (ready 아닐 때)
      boxShadow: '0 4px 12px rgba(255, 0, 0, 0.5)',
    },
  },
  selected: {
    border: '2px solid #00BFFF',
    boxShadow: '0 4px 20px rgba(0, 191, 255, 0.7)',
  },
  speaking: {
    border: '2px solid #00FF00',
    boxShadow: '0 4px 20px rgba(0, 255, 0, 0.7)',
  },
  // 참가 준비 완료한 경우 보라색으로 표출by 혜진. 감사했습니다!
  ready: {
    border: '3px solid #a855f7',
    boxShadow: '0 0 30px rgba(168, 85, 247, 0.6), inset 0 0 60px rgba(168, 85, 247, 0.15)',
    '&:hover': {
      border: '3px solid #c084fc',
      boxShadow: '0 0 40px rgba(168, 85, 247, 0.8), inset 0 0 80px rgba(168, 85, 247, 0.2)',
    },
  },
}))




const getProfileImageById = (id) => {
  try {
    return new URL(`../../assets/${id}.webp`, import.meta.url).href
  } catch {
    return new URL(`../../assets/1.webp`, import.meta.url).href
  }
}

const UserCam = memo(({ participant, isSelected, isReady = false, onClick }) => {
  const { styles, cx } = useStyles()
  const videoRef = useRef(null)
  const audioRef = useRef(null)

  const isSpeaking = useIsSpeaking(participant)

  const { isMuted: isAudioMuted } = useTrackMutedIndicator({
    participant,
    source: Track.Source.Microphone,
  })

  const { isMuted: isVideoMuted } = useTrackMutedIndicator({
    participant,
    source: Track.Source.Camera,
  })

  const profileImageId = useMemo(() => {
    if (participant?.metadata) {
      try {
        const metadata = JSON.parse(participant.metadata)
        return metadata?.profile_image_id || 1
      } catch {
        return 1
      }
    }
    return 1
  }, [participant?.metadata])

  const profileImageSrc = getProfileImageById(profileImageId)

  const isLocal = participant?.isLocal ?? false
  const nickname = participant?.identity || '알 수 없음'

  // ✅ 렌더/타겟 인식 로그
  useEffect(() => {
    if (!participant) return
  }, [participant, isLocal, isVideoMuted, isAudioMuted])

  const handleClick = useCallback(() => {
    console.log('[UserCam] click', { identity: participant?.identity })
    if (!onClick) return

    // onClick(participant) 우선
    try {
      onClick(participant)
      return
    } catch {
      // ignore
    }
    // onClick(identity) fallback
    try {
      onClick(participant?.identity)
    } catch {
      onClick()
    }
  }, [onClick, participant])

  // video attach
  useEffect(() => {
    if (!participant || !videoRef.current) return

    let mounted = true
    const videoElement = videoRef.current

    const attachVideo = async () => {
      await new Promise((resolve) => setTimeout(resolve, 100))
      if (!mounted) return

      const videoTrack = participant.videoTrackPublications.values().next().value
      if (videoTrack?.track && videoElement) {
        videoTrack.track.attach(videoElement)
        // console.log('[UserCam] 📹 video attached', nickname)
      } else {
        setTimeout(attachVideo, 500)
      }
    }

    if (!isVideoMuted) attachVideo()

    return () => {
      mounted = false
      const videoTrack = participant.videoTrackPublications.values().next().value
      if (videoTrack?.track && videoElement) {
        videoTrack.track.detach(videoElement)
        // console.log('[UserCam] 📹 video detached', nickname)
      }
    }
  }, [participant, nickname, isVideoMuted])

  // audio attach (remote only)
  useEffect(() => {
    if (!participant || isLocal || !audioRef.current) return

    const audioElement = audioRef.current
    const audioTrack = participant.audioTrackPublications.values().next().value

    if (audioTrack?.track) {
      audioTrack.track.attach(audioElement)

    }

    return () => {
      if (audioTrack?.track) audioTrack.track.detach(audioElement)
    }
  }, [participant, isLocal, nickname])

  if (!participant) return null

  return (
    <>
      {!isLocal && <audio ref={audioRef} autoPlay playsInline />}


      <Card
         className={cx(
    'cursor-target',
    styles.root,
    isReady && styles.ready,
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
        onClick={handleClick}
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
            {isVideoMuted ? <VideoOff size={14} color="#fff" /> : <Video size={14} color="#fff" />}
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
      {isReady && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: isLocal ? 40 : 8,  // "나" 뱃지 있으면 옆으로
            background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)',
            borderRadius: 4,
            padding: '4px 8px',
            fontSize: 11,
            color: '#fff',
            fontWeight: 'bold',
            zIndex: 10,
            boxShadow: '0 2px 8px rgba(168, 85, 247, 0.5)',
          }}
        >
          READY
        </div>
      )}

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
  )
})

UserCam.displayName = 'UserCam'
export default UserCam
