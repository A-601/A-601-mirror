// src/utils/bgm.js
import loginBgmUrl from '../assets/loginBgm.mp3'
import mainBgmUrl from '../assets/mainBgm.mp3'

const W_AUDIO = '__A601_BGM_AUDIO__'
const W_TRACK = '__A601_BGM_TRACK__'
const W_ARMED = '__A601_BGM_ARMED__'

function getAudio() {
  if (!window[W_AUDIO]) {
    const a = new Audio()
    a.loop = true
    a.volume = 0.5
    a.preload = 'auto'
    window[W_AUDIO] = a
    window[W_TRACK] = null
    window[W_ARMED] = false
  }
  return window[W_AUDIO]
}

function armAutoplayRetry() {
  if (window[W_ARMED]) return
  window[W_ARMED] = true

  const tryPlay = async () => {
    try {
      const a = getAudio()
      if (a.paused) await a.play()
      cleanup()
    } catch (e) {
      console.warn('BGM retry blocked:', e)
    }
  }

  const cleanup = () => {
    window.removeEventListener('pointerdown', tryPlay)
    window.removeEventListener('keydown', tryPlay)
  }

  window.addEventListener('pointerdown', tryPlay, { passive: true })
  window.addEventListener('keydown', tryPlay)
}

async function switchTrack(trackKey, url) {
  const a = getAudio()

  // 이미 같은 트랙이면: 중복 재생/리셋 금지
  if (window[W_TRACK] === trackKey) {
    if (a.paused) {
      try {
        await a.play()
      } catch (e) {
        console.warn('BGM autoplay blocked:', e)
        armAutoplayRetry()
      }
    }
    return
  }

  // 트랙 전환: 기존 즉시 중지 후 src 교체
  try {
    a.pause()
  } catch (_) {}

  window[W_TRACK] = trackKey
  a.src = url
  a.currentTime = 0
  a.load()

  try {
    await a.play()
  } catch (e) {
    console.warn('BGM autoplay blocked:', e)
    armAutoplayRetry()
  }
}

export function playLoginBgm() {
  return switchTrack('login', loginBgmUrl)
}

export function switchToMainBgm() {
  // GameMain 진입 시 Login BGM은 “같은 오디오에서” 교체되므로 겹칠 수 없음
  return switchTrack('main', mainBgmUrl)
}

export function stopBgm() {
  const a = getAudio()
  a.pause()
  a.currentTime = 0
  window[W_TRACK] = null
}
