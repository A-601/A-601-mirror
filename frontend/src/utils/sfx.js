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

export async function playImpactOnce() {
  const a = getImpactAudio();
  try {
    a.currentTime = 0;
    await a.play();
  } catch (e) {
    console.warn("impact sfx blocked:", e);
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
    a.loop = true; // ✅ 반복 재생
    a.volume = 0.6;
    window[W_NOISE_AUDIO] = a;
  }
  return window[W_NOISE_AUDIO];
}

export async function playNoiseLoop() {
  const a = getNoiseAudio();
  try {
    if (a.paused) {
      a.currentTime = 0;
      await a.play();
    }
  } catch (e) {
    console.warn("noise sfx blocked:", e);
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
