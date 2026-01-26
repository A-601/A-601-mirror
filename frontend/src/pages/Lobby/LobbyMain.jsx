// src/pages/Lobby/LobbyMain.jsx
import LobbyContainer from '../../containers/LobbyContainer';
import LobbyBackground from '../../components/common/lobbyBackground'
import Roll from '../../components/InGame/roll'

/**
 * 로비 메인 페이지
 * 
 * @description
 * JoinBtn 클릭 시 이동하는 페이지
 * 게임 시작 전 참가자들이 모여 화상 채팅을 하는 공간
 * 
 * @features
 * - 화상 채팅 (LiveKit WebRTC)
 * - 텍스트 채팅 (WebSocket)
 * - Ready/Start 시스템
 * - 기기 세팅
 * - 방 세팅 (방장)dd
 * 
 * @route /lobby/:roomId
 */
export default function LobbyMain() {
   return (
    //로비 화면
    // <LobbyBackground>
    //   <LobbyContainer />
    // </LobbyBackground>

    //직업 화면
    <LobbyBackground>
      <Roll/>
    </LobbyBackground>
  )
  
}
