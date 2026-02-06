// src/utils/bgm.js
import loginBgmUrl from "../assets/loginBgm.mp3";
import mainBgmUrl from "../assets/mainBgm.mp3";

const W_AUDIO = "__A601_BGM_AUDIO__";
const W_TRACK = "__A601_BGM_TRACK__";
const W_ARMED = "__A601_BGM_ARMED__";

// ✅ 추가: "모달 열릴 때 재생 중이었는지" 기억
const W_WAS_PLAYING = "__A601_BGM_WAS_PLAYING__";

function getAudio() {
  if (!window[W_AUDIO]) {
    const a = new Audio();
    a.loop = true;
    a.volume = 0.5;
    a.preload = "auto";
    window[W_AUDIO] = a;
    window[W_TRACK] = null;
    window[W_ARMED] = false;
    window[W_WAS_PLAYING] = false; // ✅ init
  }
  return window[W_AUDIO];
}

function armAutoplayRetry() {
  if (window[W_ARMED]) return;
  window[W_ARMED] = true;

  const tryPlay = async () => {
    try {
      const a = getAudio();
      if (a.paused) await a.play();
      cleanup();
    } catch (e) {
      console.warn("BGM retry blocked:", e);
    }
  };

  const cleanup = () => {
    window.removeEventListener("pointerdown", tryPlay);
    window.removeEventListener("keydown", tryPlay);
  };

  window.addEventListener("pointerdown", tryPlay, { passive: true });
  window.addEventListener("keydown", tryPlay);
}

async function switchTrack(trackKey, url) {
  const a = getAudio();

  if (window[W_TRACK] === trackKey) {
    if (a.paused) {
      try {
        await a.play();
      } catch (e) {
        console.warn("BGM autoplay blocked:", e);
        armAutoplayRetry();
      }
    }
    return;
  }

  try {
    a.pause();
  } catch (_) {}

  window[W_TRACK] = trackKey;
  a.src = url;
  a.currentTime = 0;
  a.load();

  try {
    await a.play();
  } catch (e) {
    console.warn("BGM autoplay blocked:", e);
    armAutoplayRetry();
  }
}

export function playLoginBgm() {
  return switchTrack("login", loginBgmUrl);
}

export function switchToMainBgm() {
  return switchTrack("main", mainBgmUrl);
}

export function stopBgm() {
  const a = getAudio();
  a.pause();
  a.currentTime = 0;
  window[W_TRACK] = null;
}

// ✅ 추가: 모달 열릴 때 "재생 중이었으면" 멈추고 기억
export function pauseBgmWithMemory() {
  const a = getAudio();
  // current track이 있고, 실제로 재생 중이면 true
  const wasPlaying = !!window[W_TRACK] && !a.paused;
  window[W_WAS_PLAYING] = wasPlaying;

  try {
    a.pause();
  } catch (_) {}
}

// ✅ 추가: 모달 닫힐 때 "열릴 때 재생 중이었으면" 재개
export async function resumeBgmIfWasPlaying() {
  const a = getAudio();

  if (!window[W_WAS_PLAYING]) return;
  if (!window[W_TRACK]) return; // 트랙 자체가 없으면 재개 불가

  try {
    if (a.paused) await a.play();
  } catch (e) {
    console.warn("BGM resume blocked:", e);
    armAutoplayRetry();
  } finally {
    window[W_WAS_PLAYING] = false; // ✅ 1회성 플래그 정리
  }
}
