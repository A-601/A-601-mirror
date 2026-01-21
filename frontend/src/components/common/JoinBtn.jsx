import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/useRoomStore';

import JoinRoomModal from '../modal/JoinRoomModal';
import { roomService } from '../../api/services/room.service';

/**
 * 방 참가 버튼 컴포넌트
 */
const JoinBtn = ({ roomId, status, isPrivate }) => {
  const navigate = useNavigate();
  const { setJoinInfo } = useRoomStore();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  // 버튼 비활성화 여부
  const isDisabled = status === 'INGAME' || status === 'FULL';

  // 버튼 텍스트
  const getButtonText = () => {
    if (status === 'INGAME') return '게임 중';
    if (status === 'FULL') return '만석';
    if (isJoining) return '입장 중...';
    return '승선';
  };

  // 버튼 스타일
  const getButtonStyle = () => {
    const baseStyle = {
      padding: '8px 20px',
      borderRadius: '8px',
      fontSize: '14px',
      fontWeight: 500,
      border: 'none',
      cursor: isDisabled || isJoining ? 'not-allowed' : 'pointer',
      transition: 'all 0.2s',
    };

    if (isDisabled) {
      return {
        ...baseStyle,
        background: '#4b5563',
        color: '#9ca3af',
      };
    }

    if (isJoining) {
      return {
        ...baseStyle,
        background: '#8B5CF6',
        color: '#fff',
      };
    }

    return {
      ...baseStyle,
      background: '#FF0000',
      color: '#fff',
      '&:hover': {
        background: '#cc0000',
      },
    };
  };

  // 승선 버튼 클릭
  const handleJoinClick = () => {
    if (isDisabled || isJoining) return;

    // 비공개방이면 모달 열기
    if (isPrivate) {
      setIsModalOpen(true);
    } else {
      // 공개방이면 바로 입장
      handleJoinRoom('');
    }
  };

  // 실제 방 입장 처리
  const handleJoinRoom = async (password = '') => {
    setIsJoining(true);

    try {
      // API 호출
      const response = await roomService.joinRoom({
        roomId: roomId,
        password: password,
      });

      console.log('✅ Join Room Response:', response);

      // 실패 메시지 처리
      if (response.message !== '참가 성공') {
        alert(response.message);
        setIsModalOpen(false);
        return;
      }

      // 성공: Zustand에 저장
      setJoinInfo({
        roomId: response.roomId,
        liveKitUrl: response.liveKitUrl,
        token: response.token,
      });

      // 모달 닫기
      setIsModalOpen(false);

      // 로비로 이동
      navigate(`/lobby/${response.roomId}`);

    } catch (error) {
      console.error('❌ Join Room Error:', error);
      
      const errorMessage = error.response?.data?.message || error.message || '방 참가에 실패했습니다.';
      alert(errorMessage);
      
      setIsModalOpen(false);
    } finally {
      setIsJoining(false);
    }
  };

  // 모달에서 승선하기 클릭
  const handleModalSubmit = ({ pin }) => {
    handleJoinRoom(pin);
  };

  return (
    <>
      <button
        onClick={handleJoinClick}
        disabled={isDisabled || isJoining}
        style={getButtonStyle()}
      >
        {getButtonText()}
      </button>

      {/* 비공개방 비밀번호 입력 모달 */}
      <JoinRoomModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
      />
    </>
  );
};

export default JoinBtn;