// src/components/Login/MypageForm.jsx
import { useMemo, useState } from "react";

import alien1 from "../../assets/alien1.png";
import aiImg from "../../assets/ai.png";
import alien2 from "../../assets/alien2.png";
import researcher1 from "../../assets/researcher1.png";

import SelectProfileModal from "../../components/modal/selectProfileModal";
import ChangePwdModal from "../../components/modal/changePwdModal";
import UserExitModal from "../../components/modal/userExitModal";

export default function MypageForm() {
  const [nickname, setNickname] = useState("nickname");
  const total_game = 0;
  const alien_wins = 0;
  const human_wins = 0;

  const profile_img = 1;

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(profile_img);

  const [isEditingNickname, setIsEditingNickname] = useState(false);
  const [draftNickname, setDraftNickname] = useState(nickname);

  // 비밀번호 변경 모달
  const [isChangePwdModalOpen, setIsChangePwdModalOpen] = useState(false);

  // 회원 탈퇴 모달
  const [isUserExitModalOpen, setIsUserExitModalOpen] = useState(false);

  const profileImageSrc = useMemo(() => {
    switch (profile_img) {
      case 1:
        return alien1;
      default:
        return alien1;
    }
  }, [profile_img]);

  const profileImages = useMemo(
    () => [
      { id: 1, src: alien1 },
      // { id: 2, src: alien2 },
      // { id: 3, src: researcher1 },
    ],
    []
  );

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

  const statRowTextStyle = "text-white text-[28px] font-bold";
  const statValueTextStyle = "text-[#ff1c1c] text-[28px] font-black";

  const openProfileModal = () => setIsProfileModalOpen(true);
  const closeProfileModal = () => setIsProfileModalOpen(false);

  const handleProfileSelect = (pickedId) => {
    setSelectedId(pickedId);
    closeProfileModal();
  };

  const onNicknameEditStart = () => {
    setDraftNickname(nickname);
    setIsEditingNickname(true);
  };

  const onNicknameEditCancel = () => {
    setDraftNickname(nickname);
    setIsEditingNickname(false);
  };

  const onNicknameEditSubmit = async () => {
    // TODO: 추후 API 호출 함수 (지금은 공란)
    // await updateNicknameApi(draftNickname);

    setNickname(draftNickname);
    setIsEditingNickname(false);
  };

  // 비밀번호 변경 버튼 클릭 -> 모달 오픈
  const onPasswordChange = () => {
    setIsChangePwdModalOpen(true);
  };

  const closeChangePwdModal = () => {
    setIsChangePwdModalOpen(false);
  };

  // 회원 탈퇴 버튼 클릭 -> 모달 오픈
  const onWithdraw = () => {
    setIsUserExitModalOpen(true);
  };

  const closeUserExitModal = () => {
    setIsUserExitModalOpen(false);
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* 프로필 이미지 */}
      <div className="mb-12">
        <div
          onClick={openProfileModal}
          className={`
            relative cursor-pointer transition-all duration-300 ease-out
            w-[130px] h-[130px] rounded-full border-2 flex items-center justify-center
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

      {/* 프로필 모달 */}
      {isProfileModalOpen && (
        <SelectProfileModal
          isOpen={isProfileModalOpen}
          onClose={closeProfileModal}
          profileImages={profileImages}
          selectedId={selectedId}
          onSelect={handleProfileSelect}
        />
      )}

      {/* 비밀번호 변경 모달 */}
      {isChangePwdModalOpen && (
        <ChangePwdModal
          isOpen={isChangePwdModalOpen}
          onClose={closeChangePwdModal}
          onSubmit={(data) => {
            // data = { password }
            // TODO: 비밀번호 변경 API 연결
            console.log("변경할 비밀번호:", data.password);
          }}
        />
      )}

      {/* 회원 탈퇴 모달 */}
      {isUserExitModalOpen && (
        <UserExitModal
          isOpen={isUserExitModalOpen}
          onClose={closeUserExitModal}
          onConfirm={() => {
            // TODO: 회원 탈퇴 API 연결
            console.log("회원 탈퇴 확정");
            closeUserExitModal();
          }}
        />
      )}

      {/* 닉네임 영역 */}
      <div className="flex items-center justify-center w-full gap-[20px] mb-8">
        {/* 닉네임 칸: 보기 모드(div) / 편집 모드(input) */}
        {!isEditingNickname ? (
          <div
            className={`${inputWidthStyle} w-[447.39px] h-[55px] px-[15px] text-white text-[28px] ${inputBgStyle} border-2 rounded-[10px] flex items-center`}
          >
            {nickname}
          </div>
        ) : (
          <input
            value={draftNickname}
            onChange={(e) => setDraftNickname(e.target.value)}
            className={`${inputWidthStyle} w-[447.39px] h-[55px] px-[15px] text-white text-[28px] ${inputBgStyle} border-2 rounded-[10px] flex items-center`}
            autoFocus
          />
        )}

        {/* 버튼 영역: 보기 모드(1개) / 편집 모드(2개) */}
        {!isEditingNickname ? (
          <button onClick={onNicknameEditStart} className={buttonStyle}>
            닉네임 변경
          </button>
        ) : (
          <div className="flex items-center gap-[20px]">
            <button onClick={onNicknameEditSubmit} className={buttonStyle}>
              변경하기
            </button>
            <button onClick={onNicknameEditCancel} className={buttonStyle}>
              취소
            </button>
          </div>
        )}
      </div>

      {/* 전적/통계 */}
      <div className="flex items-start justify-center w-full gap-[20px] mb-10">
        <div
          className={`${inputWidthStyle} w-[750px] h-[280px] ${inputBgStyle} border-2 rounded-[10px] pl-43`}
        >
          <div className="flex items-center gap-[25px]">
            <img src={aiImg} alt="ai" className="w-[90px] h-[90px] object-contain" />
            <span className={statRowTextStyle}>Total Game :</span>
            <span className={statValueTextStyle}>{total_game}</span>
          </div>

          <div className="flex items-center gap-[25px]">
            <img
              src={alien2}
              alt="alien"
              className="w-[90px] h-[90px] object-contain"
            />
            <span className={statRowTextStyle}>Alien Wins :</span>
            <span className={statValueTextStyle}>{alien_wins}</span>
          </div>

          <div className="flex items-center gap-[25px]">
            <img
              src={researcher1}
              alt="researcher"
              className="w-[90px] h-[90px] object-contain"
            />
            <span className={statRowTextStyle}>Human Wins :</span>
            <span className={statValueTextStyle}>{human_wins}</span>
          </div>
        </div>
      </div>

      {/* 하단 버튼 */}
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
