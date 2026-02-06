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
        await new Promise((resolve, reject) => {
          const im = new Image();
          im.onload = resolve;
          im.onerror = reject;
          im.src = url;
        });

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
          // noop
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

  const [isChangePwdModalOpen, setIsChangePwdModalOpen] = useState(false);

  // 회원 탈퇴 모달 (기능 유지용 - 현재 UI에 안 쓰더라도 상태는 유지)
  const [isUserExitModalOpen, setIsUserExitModalOpen] = useState(false);

  const getProfileImageById = (id) => {
    try {
      return new URL(`../../assets/${id}.webp`, import.meta.url).href;
    } catch {
      return new URL(`../../assets/1.webp`, import.meta.url).href;
    }
  };

  const profileImageSrc = useMemo(() => {
    return getProfileImageById(profile_image_id);
  }, [profile_image_id]);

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

  const { ready: imagesReady } = usePreloadImages(preloadTargets, !isLoading);

  const openProfileModal = () => setIsProfileModalOpen(true);
  const closeProfileModal = () => setIsProfileModalOpen(false);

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

  const onPasswordChange = () => {
    setIsChangePwdModalOpen(true);
  };

  const closeChangePwdModal = () => {
    setIsChangePwdModalOpen(false);
  };

  if (isLoading || !imagesReady) {
    return (
      <div className="w-full flex items-center justify-center py-20">
        <p
          className="
            text-[#ff0000] text-[24px]
            font-['Share_Tech_Mono',monospace]
            drop-shadow-[0_0_10px_rgba(255,0,0,0.35)]
          "
        >
          로딩 중...
        </p>
      </div>
    );
  }

  /* =========================
   * demo.html 테마 스타일 세트
   * + ✅ 모든 round 제거(각진 UI)
   * ========================= */

  const inputBgStyle = `
    bg-[rgba(20,0,0,0.60)]
    border border-[rgba(255,0,0,0.20)]
    shadow-[inset_0_0_30px_rgba(255,0,0,0.20)]
    focus-within:border-[rgba(255,0,0,0.70)]
    focus-within:shadow-[inset_0_0_30px_rgba(255,0,0,0.28),_0_0_18px_rgba(255,0,0,0.18)]
    outline-none
    rounded-none
  `;

  const buttonStyle = `
    relative overflow-hidden
    w-[200px] h-[55px]
    rounded-none
    border-2 border-[#ff0000]
    bg-transparent
    text-[#ff0000] text-[22px] font-bold
    shadow-[0_0_15px_rgba(255,0,0,0.20)]
    transition-all duration-300
    hover:bg-[rgba(255,0,0,0.20)]
    hover:shadow-[0_0_20px_rgba(255,0,0,0.55)]
    active:scale-95
    before:content-['']
    before:absolute before:top-0 before:left-[-120%]
    before:w-full before:h-full
    before:bg-[linear-gradient(90deg,transparent,rgba(255,0,0,0.45),transparent)]
    before:transition-all before:duration-500
    hover:before:left-[120%]
  `;

  const changebuttonStyle = `
    relative overflow-hidden
    w-[150px] h-[55px]
    rounded-none
    border-2 border-[#ff0000]
    bg-transparent
    text-[#ff0000] text-[22px] font-bold
    shadow-[0_0_15px_rgba(255,0,0,0.20)]
    transition-all duration-300
    hover:bg-[rgba(255,0,0,0.20)]
    hover:shadow-[0_0_20px_rgba(255,0,0,0.55)]
    active:scale-95
    before:content-['']
    before:absolute before:top-0 before:left-[-120%]
    before:w-full before:h-full
    before:bg-[linear-gradient(90deg,transparent,rgba(255,0,0,0.45),transparent)]
    before:transition-all before:duration-500
    hover:before:left-[120%]
  `;

  const editButtonStyle = `
    relative overflow-hidden
    w-[70px] h-[55px]
    rounded-none
    border-2 border-[#ff0000]
    bg-transparent
    text-[#ff0000] text-[18px] font-bold
    shadow-[0_0_12px_rgba(255,0,0,0.18)]
    transition-all duration-300
    hover:bg-[rgba(255,0,0,0.20)]
    hover:shadow-[0_0_18px_rgba(255,0,0,0.50)]
    active:scale-95
    before:content-['']
    before:absolute before:top-0 before:left-[-120%]
    before:w-full before:h-full
    before:bg-[linear-gradient(90deg,transparent,rgba(255,0,0,0.45),transparent)]
    before:transition-all before:duration-500
    hover:before:left-[120%]
  `;

  const statRowTextStyle = `
    text-[#fff0f0] text-[26px]
    font-['Orbitron',sans-serif]
    tracking-wide
    drop-shadow-[0_0_8px_rgba(255,255,255,0.18)]
  `;
  const statValueTextStyle = `
    text-[#ff0000] text-[28px]
    font-['Share_Tech_Mono',monospace]
    drop-shadow-[0_0_12px_rgba(255,0,0,0.35)]
  `;

  return (
    <div className="w-full h-full flex justify-center">
      <div className="flex items-start gap-[65px]">
        {/* =====================
          왼쪽 : 프로필 이미지
        ===================== */}
        <div className="flex items-center justify-center h-full">
          <div
            onClick={openProfileModal}
            className={`
              group relative cursor-pointer
              transition-all duration-300 ease-out
              w-[220px] h-[220px]
              rounded-none
              flex items-center justify-center overflow-hidden

              hover:-translate-y-[6px]
              hover:shadow-[0_25px_40px_rgba(255,0,0,0.20)]
              hover:border-2

              ${
                selectedId === profile_image_id
                  ? "border-[#ff0000] scale-110 shadow-[0_0_30px_rgba(255,0,0,0.65)]"
                  : "border-[#ff0000]/20 hover:border-[#ff0000]/70"
              }
            `}
          >
            <img
              src={profileImageSrc}
              alt="profile"
              className="w-[90%] h-[90%] rounded-none object-cover"
              draggable={false}
            />

            {/* Hover Edit Overlay */}
            <div
              className="
                pointer-events-none
                absolute inset-0
                rounded-none
                bg-black/80
                flex items-center justify-center
                opacity-0
                transition-opacity duration-300
                group-hover:opacity-100
              "
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ff0000"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[52px] h-[52px] drop-shadow-[0_0_12px_rgba(255,0,0,0.70)]"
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
                className={`
                  w-[260px] h-[55px] !pl-[12px]
                  flex items-center
                  text-[#fff0f0] text-[26px]
                  font-['Orbitron',sans-serif] font-bold
                  tracking-wide
                  ${inputBgStyle}
                `}
              >
                {nickname}
              </div>
            ) : (
              <input
                value={draftNickname}
                onChange={(e) => setDraftNickname(e.target.value)}
                className={`
                  w-[260px] h-[55px] !pl-[12px]
                  flex items-center
                  text-[#fff0f0] text-[26px]
                  font-['Orbitron',sans-serif] font-bold
                  tracking-wide
                  ${inputBgStyle}
                `}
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
            className={`
              relative overflow-hidden
              w-[430px] h-[250px]
              flex flex-col items-center justify-center gap-[20px]
              ${inputBgStyle}
            `}
          >
            {/* 스캔라인 오버레이 */}
            <div
              className="
                pointer-events-none
                absolute inset-0
                opacity-30
                bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_2px,rgba(0,0,0,0.30)_3px,rgba(0,0,0,0.40)_4px)]
              "
            />
            <div
              className="
                pointer-events-none
                absolute inset-0
                opacity-40
                bg-[linear-gradient(to_right,rgba(255,0,0,0.05),transparent)]
              "
            />

            <div className="relative z-[1] flex items-center justify-center gap-[57px]">
              <span className={statRowTextStyle}>Total Game :</span>
              <span className={statValueTextStyle}>{total_games}</span>
            </div>

            <div className="relative z-[1] flex items-center justify-center gap-[70px]">
              <span className={statRowTextStyle}>Alien Wins :</span>
              <span className={statValueTextStyle}>{wins_alien}</span>
            </div>

            <div className="relative z-[1] flex items-center justify-center gap-[40px]">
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
