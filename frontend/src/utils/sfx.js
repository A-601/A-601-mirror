import impactUrl from "../assets/impact.mp3";
import noiseUrl from "../assets/noise.mp3";

// ✅ 추가
import nightBackUrl from "../assets/night_back.mp3";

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

/* =========================
 * Night Back BGM (loop) ✅ 추가
 * - night stage에서 ALIEN이 아닐 때만 재생
 * ========================= */
const W_NIGHT_BACK_AUDIO = "__A601_NIGHT_BACK_AUDIO__";

function getNightBackAudio() {
  if (!window[W_NIGHT_BACK_AUDIO]) {
    const a = new Audio(nightBackUrl);
    a.preload = "auto";
    a.loop = true;
    a.volume = 0.65; // 필요하면 조절
    window[W_NIGHT_BACK_AUDIO] = a;
  }
  return window[W_NIGHT_BACK_AUDIO];
}

export function playNightBackLoop() {
  const a = getNightBackAudio();
  try {
    if (a.paused) {
      a.currentTime = 0;
      a.play().catch((e) => console.warn("night_back blocked:", e));
    }
  } catch (e) {
    console.warn("night_back error:", e);
  }
}

export function stopNightBackLoop() {
  const a = window[W_NIGHT_BACK_AUDIO];
  if (!a) return;
  try {
    a.pause();
    a.currentTime = 0;
  } catch (_) {}
}
