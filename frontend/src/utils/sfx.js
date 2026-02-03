import impactUrl from "../assets/impact.mp3";
import noiseUrl from "../assets/noise.mp3";

/* =========================
 * Impact (1회)
 * ========================= */
const W_IMPACT_AUDIO = "__A601_IMPACT_AUDIO__";

function getImpactAudio() {
  if (!window[W_IMPACT_AUDIO]) {
    const a = new Audio(impactUrl);
    a.preload = "auto";
    a.volume = 0.9;
    window[W_IMPACT_AUDIO] = a;
  }
  return window[W_IMPACT_AUDIO];
}

export function playImpactOnce() {
  const a = getImpactAudio();
  try {
    a.currentTime = 0;
    // ✅ await 제거: 렌더/이펙트 흐름 간섭 최소화
    a.play().catch((e) => console.warn("impact sfx blocked:", e));
  } catch (e) {
    console.warn("impact sfx error:", e);
  }
}

/* =========================
 * Noise (loop)
 * ========================= */
const W_NOISE_AUDIO = "__A601_NOISE_AUDIO__";

function getNoiseAudio() {
  if (!window[W_NOISE_AUDIO]) {
    const a = new Audio(noiseUrl);
    a.preload = "auto";
    a.loop = true;
    a.volume = 0.6;
    window[W_NOISE_AUDIO] = a;
  }
  return window[W_NOISE_AUDIO];
}

export function playNoiseLoop() {
  const a = getNoiseAudio();
  try {
    if (a.paused) {
      // loop 사운드는 굳이 매번 0으로 리셋 안 해도 되지만,
      // 처음 시작 시점만 안정적으로 맞추고 싶으면 유지
      a.currentTime = 0;
      a.play().catch((e) => console.warn("noise sfx blocked:", e));
    }
  } catch (e) {
    console.warn("noise sfx error:", e);
  }
}

export function stopNoiseLoop() {
  const a = window[W_NOISE_AUDIO];
  if (!a) return;
  try {
    a.pause();
    a.currentTime = 0;
  } catch (_) {}
}
