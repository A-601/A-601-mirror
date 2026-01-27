import { useIsSpeaking, useTrackMutedIndicator } from '@livekit/components-react'
import { Card } from 'antd'
import { createStyles } from 'antd-style'
import { Track } from 'livekit-client'
import { Video, VideoOff } from 'lucide-react'
import { memo, useCallback, useEffect, useMemo, useRef } from 'react'

/* =========================
 * Styles
 * ========================= */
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
      borderColor: '#ff4444',
      boxShadow: '0 4px 12px rgba(255, 0, 0, 0.5)',
    },
  },

  disabled: {
    opacity: 0.75,
    filter: 'grayscale(0.15)',
    '&:hover': {
      borderColor: '#FF0000',
      boxShadow: '0px 0px 50px #7a0606',
      transform: 'none',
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

  ready: {
    border: '3px solid #a855f7',
    boxShadow: '0 0 30px rgba(168, 85, 247, 0.6), inset 0 0 60px rgba(168, 85, 247, 0.15)',
    '&:hover': {
      border: '3px solid #c084fc',
      boxShadow: '0 0 40px rgba(168, 85, 247, 0.8), inset 0 0 80px rgba(168, 85, 247, 0.2)',
    },
  },

  alienPicked: {
    border: '4px solid #ff0000',
    boxShadow: '0 0 60px rgba(255, 0, 0, 0.85), inset 0 0 80px rgba(255, 0, 0, 0.25)',
    transform: 'scale(1.01)',
  },
}))

/* =========================
 * Helpers
 * ========================= */
const getProfileImageById = (id) => {
  try {
    return new URL(`../../assets/${id}.webp`, import.meta.url).href
  } catch {
    return new URL(`../../assets/1.webp`, import.meta.url).href
  }
}

const getCctvResultImage = (isAlien) => {
  try {
    return new URL(
      `../../assets/${isAlien ? 'alien_result.webp' : 'human_result.webp'}`,
      import.meta.url
    ).href
  } catch {
    return ''
  }
}

/* =========================
 * Component
 * ========================= */
const UserCam = memo(
  ({
    participant,

    isSelected,
    isReady = false,
    isAlienPicked = false,

    disableCursor = false,
    onClick,

    // ✅ CCTV 결과 표시용
    showCctvResult = false,
    cctvIsAlien = false,
  }) => {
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

    const isLocal = participant?.isLocal ?? false
    const nickname = participant?.identity || '알 수 없음'

    /* ===== profile image ===== */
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

    /* ===== CCTV result image ===== */
    const cctvResultSrc = useMemo(
      () => (showCctvResult ? getCctvResultImage(cctvIsAlien) : null),
      [showCctvResult, cctvIsAlien]
    )

    const handleClick = useCallback(() => {
      if (disableCursor) return
      onClick?.()
    }, [disableCursor, onClick])

    /* =========================
     * Video attach / detach
     * ========================= */
    useEffect(() => {
      if (!participant || !videoRef.current) return

      const videoEl = videoRef.current
      let mounted = true

      const detachVideo = () => {
        try {
          const pub = participant.videoTrackPublications.values().next().value
          if (pub?.track && videoEl) pub.track.detach(videoEl)
        } catch {}
      }

      // ✅ CCTV 결과 표시 중 → 카메라 완전히 제거
      if (showCctvResult) {
        detachVideo()
        return () => detachVideo()
      }

      const attachVideo = async () => {
        await new Promise((r) => setTimeout(r, 100))
        if (!mounted) return

        const pub = participant.videoTrackPublications.values().next().value
        if (pub?.track && videoEl) {
          pub.track.attach(videoEl)
        } else {
          setTimeout(attachVideo, 400)
        }
      }

      if (!isVideoMuted) attachVideo()

      return () => {
        mounted = false
        detachVideo()
      }
    }, [participant, isVideoMuted, showCctvResult])

    /* =========================
     * Audio attach (remote only)
     * ========================= */
    useEffect(() => {
      if (!participant || isLocal || !audioRef.current) return

      const audioEl = audioRef.current
      const pub = participant.audioTrackPublications.values().next().value

      if (pub?.track) pub.track.attach(audioEl)

      return () => {
        if (pub?.track) pub.track.detach(audioEl)
      }
    }, [participant, isLocal, isAudioMuted])

    if (!participant) return null

    return (
      <>
        {!isLocal && <audio ref={audioRef} autoPlay playsInline />}

        <Card
          className={cx(
            !disableCursor && 'cursor-target',
            styles.root,
            disableCursor && styles.disabled,
            isReady && styles.ready,
            isSelected && styles.selected,
            isSpeaking && styles.speaking,
            isAlienPicked && styles.alienPicked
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
          hoverable={!disableCursor}
        >
          {/* =========================
           * Video / Image Area
           * ========================= */}
          <div
            style={{
              flex: 1,
              position: 'relative',
              overflow: 'hidden',
              background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)',
            }}
          >
            {/* ✅ CCTV 결과 이미지 (최우선) */}
            {showCctvResult && cctvResultSrc && (
              <img
                src={cctvResultSrc}
                alt="cctv-result"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  zIndex: 5,
                }}
              />
            )}

            {/* ✅ 정상 비디오 */}
            {!showCctvResult && !isVideoMuted && (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted={isLocal}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  backgroundColor: '#000',
                }}
              />
            )}

            {/* ✅ 비디오 꺼짐 → 프로필 */}
            {!showCctvResult && isVideoMuted && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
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
                    width: 110,
                    height: 110,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '3px solid rgba(255, 0, 0, 0.4)',
                    boxShadow: '0 0 30px rgba(255, 0, 0, 0.2)',
                  }}
                />
              </div>
            )}

            {/* 카메라 상태 아이콘 */}
            {!showCctvResult && (
              <div
                style={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  background: isVideoMuted
                    ? 'rgba(255, 0, 0, 0.8)'
                    : 'rgba(0, 255, 0, 0.8)',
                  borderRadius: 4,
                  padding: '4px 6px',
                  display: 'flex',
                  alignItems: 'center',
                  zIndex: 10,
                }}
              >
                {isVideoMuted ? <VideoOff size={14} color="#fff" /> : <Video size={14} color="#fff" />}
              </div>
            )}

            {/* 로컬 표시 */}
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

            {/* READY */}
            {isReady && (
              <div
                style={{
                  position: 'absolute',
                  top: 8,
                  left: isLocal ? 40 : 8,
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

            {/* 선택 완료 */}
            {disableCursor && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 10,
                  left: 10,
                  background: 'rgba(0,0,0,0.55)',
                  border: '1px solid rgba(255,0,0,0.35)',
                  borderRadius: 6,
                  padding: '4px 8px',
                  color: '#fff',
                  fontSize: 11,
                  zIndex: 10,
                }}
              >
                선택 완료
              </div>
            )}
          </div>

          {/* =========================
           * Footer
           * ========================= */}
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
  }
)

UserCam.displayName = 'UserCam'
export default UserCam
