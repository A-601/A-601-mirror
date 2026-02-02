// src/components/Login/MypageForm.jsx
import { useEffect, useMemo, useState } from "react";
import { userService } from "../../api/services/user.service";

import aiImg from "../../assets/ai.webp";

import { useNavigate } from "react-router-dom";
import ChangePwdModal from "../../components/modal/changePwdModal";
import SelectProfileModal from "../../components/modal/selectProfileModal";

function usePreloadImages(urls, enabled = true) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState([]);

  useEffect(() => {
    if (!enabled) {
      setReady(false);
      setFailed([]);
      return;
    }

    const list = (urls || []).filter(Boolean);
    if (list.length === 0) {
      setReady(true);
      setFailed([]);
      return;
    }

    let cancelled = false;

    const preloadOne = async (url) => {
      try {
        // 1) load
        await new Promise((resolve, reject) => {
          const im = new Image();
          im.onload = resolve;
          im.onerror = reject;
          im.src = url;
        });

        // 2) decode (지원 시)
        const im2 = new Image();
        im2.src = url;
        if (im2.decode) {
          await im2.decode();
        }

        return { ok: true, url };
      } catch {
        return { ok: false, url };
      }
    };

    (async () => {
      setReady(false);
      setFailed([]);

      const results = await Promise.allSettled(list.map(preloadOne));
      if (cancelled) return;

      const failedUrls = [];
      for (const r of results) {
        if (r.status === "fulfilled") {
          if (!r.value?.ok) failedUrls.push(r.value?.url);
        } else {
        }
      }

      setFailed(failedUrls);

      setReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, urls]);

  return { ready, failed };
}

export default function MypageForm() {
  // 프로필 데이터 상태
  const [profileData, setProfileData] = useState({
    nickname: "",
    total_games: 0,
    wins_alien: 0,
    wins_human: 0,
    profile_image_id: 1,
  });
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(1);

  const [isEditingNickname, setIsEditingNickname] = useState(false);
  const [draftNickname, setDraftNickname] = useState("");

  const goToMain = () => {
    navigate("/main");
  };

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

  const { nickname, total_games, wins_alien, wins_human, profile_image_id } =
    profileData;

  // 비밀번호 변경 모달
  const [isChangePwdModalOpen, setIsChangePwdModalOpen] = useState(false);

  // 회원 탈퇴 모달
  const [isUserExitModalOpen, setIsUserExitModalOpen] = useState(false);

  // 동적으로 이미지 불러오기 (빌드 환경에서도 안전)
  const getProfileImageById = (id) => {
    try {
      return new URL(`../../assets/${id}.webp`, import.meta.url).href;
    } catch {
      return new URL(`../../assets/1.webp`, import.meta.url).href; // 기본값
    }
  };

  const profileImageSrc = useMemo(() => {
    return getProfileImageById(profile_image_id);
  }, [profile_image_id]);

  // 선택 가능한 프로필 이미지 목록
  const profileImages = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        id: i + 1,
        src: getProfileImageById(i + 1),
      })),
    [],
  );

  const statAlienSrc = useMemo(() => getProfileImageById(2), []);
  const statHumanSrc = useMemo(() => getProfileImageById(3), []);

  const preloadTargets = useMemo(() => {
    const modalAll = profileImages.map((p) => p.src);
    return [profileImageSrc, aiImg, statAlienSrc, statHumanSrc, ...modalAll];
  }, [profileImageSrc, profileImages, statAlienSrc, statHumanSrc]);

  // 프로필 데이터가 준비된 뒤에 이미지 preload 시작
  const { ready: imagesReady } = usePreloadImages(preloadTargets, !isLoading);

  const openProfileModal = () => setIsProfileModalOpen(true);
  const closeProfileModal = () => setIsProfileModalOpen(false);

  // 프로필 이미지 선택
  const handleProfileSelect = async (pickedId) => {
    try {
      await userService.updateProfileImage(pickedId);
      setSelectedId(pickedId);
      setProfileData((prev) => ({ ...prev, profile_image_id: pickedId }));
      closeProfileModal();
    } catch (error) {
      console.error("프로필 이미지 변경 실패:", error);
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
      setProfileData((prev) => ({ ...prev, nickname: draftNickname }));
      setIsEditingNickname(false);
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

  // 로딩(프로필 API) 또는 이미지 준비 전에는 "로딩 화면" 유지
  if (isLoading || !imagesReady) {
    return (
      <div className="w-full flex items-center justify-center py-20">
        <p className="text-white text-[24px]">로딩 중...</p>
      </div>
    );
  }

  const inputBgStyle =
    "bg-[radial-gradient(circle_at_center, border-[#ff0000]/25 focus:border-[#ff0000]/70 outline-none";

  const buttonStyle = `
    w-[200px] h-[55px] rounded-[10px]
    border border-[#ff1c1c]
    text-white text-[23px] font-bold
    bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
    shadow-[0_0_25px_rgba(255,0,0,0.5)]
    transition-all hover:scale-105 hover:brightness-125 active:scale-95
  `;

  const changebuttonStyle = `
    w-[150px] h-[55px] rounded-[10px]
    border border-[#ff1c1c]
    text-white text-[23px] font-bold
    bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
    shadow-[0_0_25px_rgba(255,0,0,0.5)]
    transition-all hover:scale-105 hover:brightness-125 active:scale-95
  `;

  const editButtonStyle = `
    w-[70px] h-[55px] rounded-[10px]
    border border-[#ff1c1c]
    text-white text-[20px] font-bold
    bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
    shadow-[0_0_25px_rgba(255,0,0,0.5)]
    transition-all hover:scale-105 hover:brightness-125 active:scale-95
  `;

  const statRowTextStyle = "text-white text-[28px]";
  const statValueTextStyle = "text-[#ff1c1c] text-[28px]";

  return (
    <div className="w-full h-full flex justify-center">
      {/* 전체 가로 레이아웃 */}
      <div className="flex items-start gap-[65px]">
        {/* =====================
          왼쪽 : 프로필 이미지
      ===================== */}
        <div className="flex items-center justify-center h-full">
          <div
            onClick={openProfileModal}
            className={`
              group
              relative cursor-pointer
              transition-all duration-300 ease-out
              w-[220px] h-[220px] rounded-full
              flex items-center justify-center overflow-hidden

              hover:-translate-y-[6px]
              hover:shadow-[0_25px_40px_rgba(255,0,0,0.35)]
              hover:border-2

              ${
                selectedId === profile_image_id
                  ? "border-[#ff0000] scale-110 shadow-[0_0_30px_rgba(255,0,0,0.9)]"
                  : "border-[#ff0000]/20 hover:border-[#ff0000]/70"
              }
            `}
          >
            {/* 프로필 이미지 */}
            <img
              src={profileImageSrc}
              alt="profile"
              className="w-[90%] h-[90%] rounded-full object-cover"
              draggable={false}
            />

            {/* ===== Hover Edit Overlay ===== */}
            <div
              className="
                pointer-events-none
                absolute inset-0
                rounded-full
                bg-black/80
                flex items-center justify-center
                opacity-0
                transition-opacity duration-300
                group-hover:opacity-100
              "
            >
              {/* 연필 아이콘 */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="red"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[52px] h-[52px] drop-shadow-[0_0_12px_rgba(255,0,0,0.9)]"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </div>
          </div>
        </div>

        {/* =====================
          오른쪽 : 나머지 영역
      ===================== */}
        <div className="flex flex-col items-center justify-center h-full gap-[20px]">
          {/* 닉네임 영역 */}
          <div className="flex items-center gap-[20px]">
            {!isEditingNickname ? (
              <div
                className={`w-[260px] h-[55px] !pl-[10px] flex items-center text-white text-[28px]
                           ${inputBgStyle} border-2 rounded-[10px]`}
              >
                {nickname}
              </div>
            ) : (
              <input
                value={draftNickname}
                onChange={(e) => setDraftNickname(e.target.value)}
                className={`w-[260px] h-[55px] !pl-[10px] flex items-center text-white text-[30px]
                             ${inputBgStyle} border-2 rounded-[10px]`}
                autoFocus
              />
            )}

            {!isEditingNickname ? (
              <button
                onClick={onNicknameEditStart}
                className={changebuttonStyle}
              >
                변경
              </button>
            ) : (
              <div className="flex gap-[10px]">
                <button
                  onClick={onNicknameEditSubmit}
                  className={editButtonStyle}
                >
                  변경
                </button>
                <button
                  onClick={onNicknameEditCancel}
                  className={editButtonStyle}
                >
                  취소
                </button>
              </div>
            )}
          </div>

          {/* 전적/통계 */}
          <div
            className={`w-[430px] h-[250px] ${inputBgStyle} border-2 rounded-[10px]
            flex flex-col items-center justify-center gap-[20px]`}
          >
            <div className="flex items-center justify-center gap-[70px]">
              <span className={statRowTextStyle}>Total Game :</span>
              <span className={statValueTextStyle}>{total_games}</span>
            </div>

            <div className="flex items-center justify-center gap-[70px]">
              <span className={statRowTextStyle}>Alien Wins :</span>
              <span className={statValueTextStyle}>{wins_alien}</span>
            </div>

            <div className="flex items-center justify-center gap-[50px]">
              <span className={statRowTextStyle}>Human Wins :</span>
              <span className={statValueTextStyle}>{wins_human}</span>
            </div>
          </div>

          {/* 하단 버튼 */}
          <div className="flex gap-[30px]">
            <button onClick={onPasswordChange} className={buttonStyle}>
              비밀번호변경
            </button>
            <button onClick={goToMain} className={buttonStyle}>
              돌아가기
            </button>
          </div>
        </div>
      </div>

      {/* 모달들 */}
      {isProfileModalOpen && (
        <SelectProfileModal
          isOpen
          onClose={closeProfileModal}
          profileImages={profileImages}
          selectedId={selectedId}
          onSelect={handleProfileSelect}
        />
      )}

      {isChangePwdModalOpen && (
        <ChangePwdModal
          isOpen
          onClose={closeChangePwdModal}
          onSubmit={async (data) => {
            await userService.changePassword(data.password);
            closeChangePwdModal();
          }}
        />
      )}
    </div>
  );
}
