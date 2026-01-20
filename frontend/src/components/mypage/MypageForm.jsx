// src/components/Login/MypageForm.jsx
import { useMemo, useState } from "react";

import alien1 from "../../assets/alien1.png";
import aiImg from "../../assets/ai.png";
import alien2 from "../../assets/alien2.png";
import researcher1 from "../../assets/researcher1.png";

//import SelectProfileModal from "../../components/modal/selectProfileModal";

export default function MypageForm() {
  const nickname = "nickname";
  const total_game = 0;
  const alien_wins = 0;
  const human_wins = 0;

  // 서버에서 내려온 프로필 이미지 id라고 가정
  const profile_img = 1;

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(profile_img);

  // profile_img 값에 따라 실제 이미지 매핑 (현재는 1 -> alien1)
  const profileImageSrc = useMemo(() => {
    switch (profile_img) {
      case 1:
        return alien1;
      default:
        return alien1;
    }
  }, [profile_img]);

  // 모달에서 사용할 이미지 리스트 (현재는 1개만)
  const profileImages = useMemo(
    () => [
      { id: 1, src: alien1 },
      // 추후 확장 시:
      // { id: 2, src: alien2 },
      // { id: 3, src: researcher1 },
    ],
    []
  );

  const labelStyle = "text-white text-[22px] font-bold w-[170px] text-left";
  const inputWidthStyle = "w-[520px]";
  const inputBgStyle =
    "bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.18)_0%,rgba(19,7,29,1)_50%,rgba(12,7,19,1)_100%)] border-[#ff0000]/25 focus:border-[#ff0000]/70 outline-none";

  const buttonStyle = `
    w-[200px] h-[55px] rounded-[10px]
    border border-[#ff1c1c]
    text-white text-[28px] font-bold
    bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
    shadow-[0_0_25px_rgba(255,0,0,0.5)]
    transition-all hover:scale-105 hover:brightness-125 active:scale-95
  `;

  const statRowTextStyle = "text-white text-[22px] font-bold";
  const statValueTextStyle = "text-[#ff1c1c] text-[22px] font-black";

  const openProfileModal = () => setIsProfileModalOpen(true);
  const closeProfileModal = () => setIsProfileModalOpen(false);

  // 모달에서 선택된 프로필 반영 (현재 컴포넌트 내부에서만 처리)
  const handleProfileSelect = (pickedId) => {
    setSelectedId(pickedId);
    closeProfileModal();
  };

  const onNicknameChange = () => {
    // TODO: 닉네임 변경 모달/페이지 연결
  };

  const onPasswordChange = () => {
    // TODO: 비밀번호 변경 페이지 연결
  };

  const onWithdraw = () => {
    // TODO: 회원탈퇴 확인 모달/로직 연결
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* 프로필 이미지 영역 (profile_img 하나만 표시) */}
      <div className="mb-12">
        <div
          onClick={openProfileModal}
          className={`
            relative cursor-pointer transition-all duration-300 ease-out
            w-[100px] h-[100px] rounded-full border-2 flex items-center justify-center
            ${
              selectedId === profile_img
                ? "border-[#ff0000] scale-115 shadow-[0_0_20px_rgba(255,0,0,0.9)]"
                : "border-[#ff0000]/20 hover:border-[#ff0000]/60 scale-100"
            }
          `}
          title="프로필 선택"
        >
          <img
            src={profileImageSrc}
            alt="profile"
            className="w-[90%] h-[90%] rounded-full object-cover"
          />
        </div>
      </div>

      {/* 모달 */}
      {/* {isProfileModalOpen && (
        // <SelectProfileModal
          isOpen={isProfileModalOpen}
          onClose={closeProfileModal}
          profileImages={profileImages}
          selectedId={selectedId}
          onSelect={handleProfileSelect}
        />
      )} */}

      {/* 닉네임 표시 + 닉네임 변경 버튼 */}
      <div className="flex items-center justify-center w-full gap-[20px] mb-8">
        <label className={labelStyle}>닉네임</label>

        <div
          className={`${inputWidthStyle} h-[52px] px-[15px] text-white text-[18px] ${inputBgStyle} border-2 rounded-[10px] flex items-center`}
        >
          {nickname}
        </div>

        <button onClick={onNicknameChange} className={buttonStyle}>
          닉네임 변경
        </button>
      </div>

      {/* 전적/통계 3줄 표시 */}
      <div className="flex items-start justify-center w-full gap-[20px] mb-10">
        <label className={labelStyle}>전적</label>

        <div
          className={`${inputWidthStyle} px-[18px] py-[14px] ${inputBgStyle} border-2 rounded-[10px]`}
        >
          {/* Total Game */}
          <div className="flex items-center gap-[14px] py-[8px]">
            <img
              src={aiImg}
              alt="ai"
              className="w-[34px] h-[34px] object-contain"
            />
            <span className={statRowTextStyle}>Total Game :</span>
            <span className={statValueTextStyle}>{total_game}</span>
          </div>

          {/* Alien Wins */}
          <div className="flex items-center gap-[14px] py-[8px]">
            <img
              src={alien2}
              alt="alien"
              className="w-[34px] h-[34px] object-contain"
            />
            <span className={statRowTextStyle}>Alien Wins :</span>
            <span className={statValueTextStyle}>{alien_wins}</span>
          </div>

          {/* Human Wins */}
          <div className="flex items-center gap-[14px] py-[8px]">
            <img
              src={researcher1}
              alt="researcher"
              className="w-[34px] h-[34px] object-contain"
            />
            <span className={statRowTextStyle}>Human Wins :</span>
            <span className={statValueTextStyle}>{human_wins}</span>
          </div>
        </div>
      </div>

      {/* 하단 버튼 2개 */}
      <div className="flex items-center justify-center w-full gap-[30px]">
        <button onClick={onPasswordChange} className={buttonStyle}>
          비밀번호변경
        </button>

        <button onClick={onWithdraw} className={buttonStyle}>
          회원 탈퇴
        </button>
      </div>
    </div>
  );
}
