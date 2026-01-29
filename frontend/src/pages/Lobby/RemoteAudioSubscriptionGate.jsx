// src/pages/Lobby/RemoteAudioSubscriptionGate.jsx
import { useRoomContext } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import { useEffect, useMemo } from "react";

/**
 * 원격 오디오 "수신" 자체를 끊어서
 *    mute 동안 들어온 음성은 재생되지 않고 "버려지게" 만든다.
 */
export default function RemoteAudioSubscriptionGate({ currentStage }) {
  const room = useRoomContext();

  const canHearRemoteAudio = useMemo(() => {
    return (
      currentStage === "lobby" ||
      currentStage === "morning" ||
      currentStage === "night"
    );
  }, [currentStage]);

  useEffect(() => {
    if (!room) return;

    const applyToParticipant = (p) => {
      if (!p?.audioTrackPublications) return;
      for (const pub of p.audioTrackPublications.values()) {
        // pub는 RemoteTrackPublication
        // 구독을 끊으면 해당 기간의 음성은 수신되지 않아 "밀림 재생"이 없음
        try {
          pub.setSubscribed(Boolean(canHearRemoteAudio));
        } catch {
          // ignore
        }
      }
    };

    const applyToAll = () => {
      // 현재 방에 있는 모든 원격 참가자에 적용
      for (const p of room.remoteParticipants.values()) {
        applyToParticipant(p);
      }
    };

    // 즉시 반영
    applyToAll();

    // 이후 새로 들어오거나, 트랙이 새로 publish될 때도 현재 정책 적용
    const onParticipantConnected = (p) => applyToParticipant(p);
    const onTrackPublished = (pub, p) => {
      // pub가 오디오면 적용
      if (pub?.kind === "audio") {
        try {
          pub.setSubscribed(Boolean(canHearRemoteAudio));
        } catch {
          // ignore
        }
      } else {
        // audioTrackPublications 쪽을 신뢰하고 싶으면 아래도 OK
        applyToParticipant(p);
      }
    };

    room.on(RoomEvent.ParticipantConnected, onParticipantConnected);
    room.on(RoomEvent.TrackPublished, onTrackPublished);

    return () => {
      room.off(RoomEvent.ParticipantConnected, onParticipantConnected);
      room.off(RoomEvent.TrackPublished, onTrackPublished);
    };
  }, [room, canHearRemoteAudio]);

  return null;
}
