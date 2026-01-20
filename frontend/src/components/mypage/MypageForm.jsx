// src/components/Login/MypageForm.jsx
import { useMemo, useState, useEffect } from "react";
import { userService } from "../../api/services/user.service";

import alien1 from "../../assets/alien1.png";
import aiImg from "../../assets/ai.png";
import alien2 from "../../assets/alien2.png";
import researcher1 from "../../assets/researcher1.png";

import SelectProfileModal from "../../components/modal/selectProfileModal";
import ChangePwdModal from "../../components/modal/changePwdModal";
import UserExitModal from "../../components/modal/userExitModal";

export default function MypageForm() {
  // 프로필 데이터 상태
  const [profileData, setProfileData] = useState({
    nickname: "",
    total_games: 0,
    wins_alien: 0,
    wins_human: 0,
    profile_image_id: 1,
  });

  const [isLoading, setIsLoading] = useState(true);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(1);

  const [isEditingNickname, setIsEditingNickname] = useState(false);
  const [draftNickname, setDraftNickname] = useState("");

  
  useEffect(() => {
    fetchProfile();
  }, []);

  // 프로필 조회
  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const data = await userService.getProfile();
      setProfileData({
        nickname: data.nickname,
        total_games: data.total_games,
        wins_alien: data.wins_alien,
        wins_human: data.wins_human,
        profile_image_id: data.profile_image_id,
      });
      setSelectedId(data.profile_image_id);
      setDraftNickname(data.nickname);
    } catch (error) {
      console.error("프로필 조회 실패:", error);
      alert("프로필 정보를 불러오는데 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const { nickname, total_games, wins_alien, wins_human, profile_image_id } = profileData;

  // 비밀번호 변경 모달
  const [isChangePwdModalOpen, setIsChangePwdModalOpen] = useState(false);

  // 회원 탈퇴 모달
  const [isUserExitModalOpen, setIsUserExitModalOpen] = useState(false);

  const profileImageSrc = useMemo(() => {
    switch (profile_image_id) {
      case 1:
        return alien1;
      default:
        return alien1;
    }
  }, [profile_image_id]);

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

  // 편집모드 전용 (작은 버튼)
  const editButtonStyle = `
    w-[140px] h-[55px] rounded-[10px]
    border border-[#ff1c1c]
    text-white text-[24px] font-bold
    bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
    shadow-[0_0_25px_rgba(255,0,0,0.5)]
    transition-all hover:scale-105 hover:brightness-125 active:scale-95
  `;


  const statRowTextStyle = "text-white text-[28px] font-bold";
  const statValueTextStyle = "text-[#ff1c1c] text-[28px] font-black";

  const openProfileModal = () => setIsProfileModalOpen(true);
  const closeProfileModal = () => setIsProfileModalOpen(false);

  // 프로필 이미지 선택
  const handleProfileSelect = async (pickedId) => {
    try {
      await userService.updateProfileImage(pickedId);
      setSelectedId(pickedId);
      setProfileData(prev => ({ ...prev, profile_image_id: pickedId }));
      closeProfileModal();
      alert("프로필 이미지가 변경되었습니다.");
    } catch (error) {
      console.error("프로필 이미지 변경 실패:", error);
      alert("프로필 이미지 변경에 실패했습니다.");
    }
  };

  const onNicknameEditStart = () => {
    setDraftNickname(nickname);
    setIsEditingNickname(true);
  };

  const onNicknameEditCancel = () => {
    setDraftNickname(nickname);
    setIsEditingNickname(false);
  };

  // 닉네임 변경 제출
  const onNicknameEditSubmit = async () => {
    if (!draftNickname.trim()) {
      alert("닉네임을 입력해주세요.");
      return;
    }

    if (draftNickname === nickname) {
      setIsEditingNickname(false);
      return;
    }

    try {
      await userService.updateNickname(draftNickname);
      setProfileData(prev => ({ ...prev, nickname: draftNickname }));
      setIsEditingNickname(false);
      alert("닉네임이 변경되었습니다.");
    } catch (error) {
      console.error("닉네임 변경 실패:", error);
      alert("닉네임 변경에 실패했습니다.");
    }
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

  // 로딩 중일 때
  if (isLoading) {
    return (
      <div className="w-full flex items-center justify-center py-20">
        <p className="text-white text-[24px]">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center gap-[30px]">
      {/* 프로필 이미지 */}
      <div className="mb-12">
        <div
          onClick={openProfileModal}
          className={`
            relative cursor-pointer transition-all duration-300 ease-out
            w-[130px] h-[130px] rounded-full border-2 flex items-center justify-center
            ${
              selectedId === profile_image_id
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
            className={`${inputWidthStyle} w-[320px] md:w-[435px] h-[55px] px-[15px] text-white text-[28px] ${inputBgStyle} border-2 rounded-[10px] flex items-center`}
            autoFocus
          />
        )}

        {/* 버튼 영역: 보기 모드(1개) / 편집 모드(2개) */}
        {!isEditingNickname ? (
          <button onClick={onNicknameEditStart} className={buttonStyle}>
            닉네임 변경
          </button>
        ) : (
          <div className="flex items-center gap-[14px]">
            <button onClick={onNicknameEditSubmit} className={editButtonStyle}>
              변경하기
            </button>
            <button onClick={onNicknameEditCancel} className={editButtonStyle}>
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
          <div className="flex items-center gap-[25px] !ml-35">
            <img src={aiImg} alt="ai" className="w-[90px] h-[90px] object-contain" />
            <span className={statRowTextStyle}>Total Game :</span>
            <span className={statValueTextStyle}>{total_games}</span>
          </div>

          <div className="flex items-center gap-[25px] !ml-35">
            <img
              src={alien2}
              alt="alien"
              className="w-[90px] h-[90px] object-contain"
            />
            <span className={statRowTextStyle}>Alien Wins :</span>
            <span className={statValueTextStyle}>{wins_alien}</span>
          </div>

          <div className="flex items-center gap-[25px] !ml-35">
            <img
              src={researcher1}
              alt="researcher"
              className="w-[90px] h-[90px] object-contain"
            />
            <span className={statRowTextStyle}>Human Wins :</span>
            <span className={statValueTextStyle}>{wins_human}</span>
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