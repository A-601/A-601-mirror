import {
  DownOutlined,
  UpOutlined,
  VideoCameraAddOutlined,
} from "@ant-design/icons";
import { useEffect, useRef, useState } from "react";

export const DeviceSettingModal = ({
  isOpen,
  onClose,
  onComplete,

  // ✅ 현재 상태를 주입받아 그대로 표시
  currentVideoEnabled = false,
  currentAudioEnabled = false,
  currentSelectedVideoDevice = null,
  currentSelectedAudioDevice = null,
}) => {
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  const [videoDevices, setVideoDevices] = useState([]);
  const [audioInputDevices, setAudioInputDevices] = useState([]);
  const [selectedVideoDevice, setSelectedVideoDevice] = useState(null);
  const [selectedAudioDevice, setSelectedAudioDevice] = useState(null);

  const [showVideoDevices, setShowVideoDevices] = useState(false);
  const [showAudioDevices, setShowAudioDevices] = useState(false);

  const videoRef = useRef(null);
  const videoStreamRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);

  /* =========================================================
     ✅ 반응형 Scale (고정 캔버스 + transform scale)
     - "높이 기준" 우선으로 줄어들고, 가로도 넘치면 제한
     ========================================================= */
  const BASE_W = 920; // .a601-terminal width: min(920px, 100%)
  const BASE_H = 720; // ✅ 고정 캔버스 높이(안전값). 필요시 680~760 조절 가능
  const FIXED_PADDING = 20; // overlay padding과 맞춤
  const MIN_SCALE = 0.6;

  const viewportRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!isOpen) return;

    const el = viewportRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;

      const w = cr.width;
      const h = cr.height;

      const availW = Math.max(0, w - FIXED_PADDING * 2);
      const availH = Math.max(0, h - FIXED_PADDING * 2);

      // ✅ 높이 기준 우선 + 가로 제한
      const sByH = availH / BASE_H;
      const sByW = availW / BASE_W;

      const raw = Math.min(sByH, sByW, 1);
      const next = Math.max(raw, MIN_SCALE);

      setScale((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen]);

  // ✅ 모달 open 시 "현재 상태"로 초기화
  useEffect(() => {
    if (!isOpen) return;

    setVideoEnabled(Boolean(currentVideoEnabled));
    setAudioEnabled(Boolean(currentAudioEnabled));
    setSelectedVideoDevice(currentSelectedVideoDevice);
    setSelectedAudioDevice(currentSelectedAudioDevice);

    setShowVideoDevices(false);
    setShowAudioDevices(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // 기기 목록 가져오기
  useEffect(() => {
    if (!isOpen) return;

    const getDevices = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        stream.getTracks().forEach((track) => track.stop());

        const devices = await navigator.mediaDevices.enumerateDevices();

        const videoInputs = devices.filter((d) => d.kind === "videoinput");
        const audioInputs = devices.filter((d) => d.kind === "audioinput");

        setVideoDevices(videoInputs);
        setAudioInputDevices(audioInputs);

        setSelectedVideoDevice((prev) => {
          const wanted = prev ?? currentSelectedVideoDevice;
          if (wanted && videoInputs.some((d) => d.deviceId === wanted))
            return wanted;
          return videoInputs[0]?.deviceId ?? null;
        });

        setSelectedAudioDevice((prev) => {
          const wanted = prev ?? currentSelectedAudioDevice;
          if (wanted && audioInputs.some((d) => d.deviceId === wanted))
            return wanted;
          return audioInputs[0]?.deviceId ?? null;
        });
      } catch (error) {
        console.error("❌ 기기 목록 가져오기 실패:", error);
      }
    };

    getDevices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // ⭐ 비디오 스트림 시작/중지
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    const stopVideoStream = () => {
      if (videoStreamRef.current) {
        videoStreamRef.current.getTracks().forEach((t) => t.stop());
        videoStreamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };

    const startVideo = async () => {
      if (!videoEnabled) {
        stopVideoStream();
        return;
      }
      if (!selectedVideoDevice) return;

      try {
        stopVideoStream();

        const stream = await navigator.mediaDevices.getUserMedia({
          video: selectedVideoDevice
            ? { deviceId: { exact: selectedVideoDevice } }
            : true,
          audio: false,
        });

        if (cancelled || !isOpen || !videoRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        videoStreamRef.current = stream;
        videoRef.current.srcObject = stream;
      } catch (error) {
        console.error("❌ 카메라 접근 실패:", error);
        alert("카메라 접근 권한이 필요합니다.");
        setVideoEnabled(false);
        stopVideoStream();
      }
    };

    startVideo();

    return () => {
      cancelled = true;
      stopVideoStream();
    };
  }, [videoEnabled, selectedVideoDevice, isOpen]);

  // 오디오 레벨 측정
  useEffect(() => {
    if (!isOpen) return;

    const startAudio = async () => {
      if (audioEnabled) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: selectedAudioDevice
              ? { deviceId: { exact: selectedAudioDevice } }
              : true,
            video: false,
          });

          audioStreamRef.current = stream;

          const audioContext = new (
            window.AudioContext || window.webkitAudioContext
          )();
          const analyser = audioContext.createAnalyser();
          const microphone = audioContext.createMediaStreamSource(stream);

          analyser.fftSize = 256;
          microphone.connect(analyser);

          audioContextRef.current = audioContext;
          analyserRef.current = analyser;

          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateLevel = () => {
            analyser.getByteFrequencyData(dataArray);
            const average =
              dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
            setAudioLevel(Math.min(100, (average / 255) * 100));
            animationFrameRef.current = requestAnimationFrame(updateLevel);
          };

          updateLevel();
        } catch (error) {
          console.error("❌ 마이크 접근 실패:", error);
          alert("마이크 접근 권한이 필요합니다.");
          setAudioEnabled(false);
        }
      } else {
        if (animationFrameRef.current)
          cancelAnimationFrame(animationFrameRef.current);
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach((t) => t.stop());
          audioStreamRef.current = null;
        }
        setAudioLevel(0);
      }
    };

    startAudio();

    return () => {
      if (animationFrameRef.current)
        cancelAnimationFrame(animationFrameRef.current);
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((t) => t.stop());
        audioStreamRef.current = null;
      }
    };
  }, [audioEnabled, selectedAudioDevice, isOpen]);

  const handleVideoDeviceChange = (deviceId) => {
    setSelectedVideoDevice(deviceId);
    setShowVideoDevices(false);

    if (videoEnabled && videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach((t) => t.stop());
    }
  };

  const handleAudioDeviceChange = (deviceId) => {
    setSelectedAudioDevice(deviceId);
    setShowAudioDevices(false);

    if (audioEnabled && audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
    }
  };

  const getDeviceName = (deviceId, devices) => {
    const device = devices.find((d) => d.deviceId === deviceId);
    return device?.label || "기본 기기";
  };

  // ✅ CLOSE 누르면 적용 + 닫기
  const handleCloseApply = () => {
    try {
      onComplete?.({
        videoEnabled,
        audioEnabled,
        selectedVideoDevice,
        selectedAudioDevice,
      });
    } finally {
      onClose?.();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <style>{`
        .a601-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 9999;

          /* ✅ 스크롤 가능(모달이 커질 때) */
          overflow: auto;

          display: flex;
          align-items: center;
          justify-content: center;

          background: rgba(0,0,0,0.78);
          backdrop-filter: blur(10px);

          padding: ${FIXED_PADDING}px;

          /* ✅ 스크롤 시에도 중앙 유지 감(여유공간 있을 때) */
          box-sizing: border-box;
        }

        /* ✅ 중앙/스케일 기준 박스: 실제 viewport 사이즈 측정용 */
        .a601-viewport {
          width: 100%;
          min-height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* ✅ 스케일된 점유 영역 */
        .a601-sizer {
          width: calc(${BASE_W}px * var(--a601-scale, 1));
          height: calc(${BASE_H}px * var(--a601-scale, 1));
          display: flex;
          align-items: center;
          justify-content: center;
        }

        /* ✅ 고정 캔버스 */
        .a601-terminal {
          width: ${BASE_W}px;
          /* ✅ 고정 높이(스케일 기준). 내부 내용은 그대로 */
          box-sizing: border-box;

          transform: scale(var(--a601-scale, 1));
          transform-origin: center center;

          background: var(--color-panel-metal, #1a1010);
          border: 4px solid #331111;
          border-image: linear-gradient(to bottom right, #662222, #220505, #662222) 1;
          box-shadow: inset 0 0 50px rgba(0,0,0,0.8), 0 0 30px rgba(255,0,0,0.15);
          padding: 18px;
          position: relative;
        }

        .a601-terminal::before,
        .a601-terminal::after {
          content: '';
          position: absolute;
          width: 15px;
          height: 15px;
          background: #220505;
          border: 2px solid #552222;
          box-shadow: inset 2px 2px 5px rgba(0,0,0,0.8);
        }
        .a601-terminal::before { top: 10px; left: 10px; }
        .a601-terminal::after  { top: 10px; right: 10px; }

        .a601-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-bottom: 10px;
          border-bottom: 2px solid rgba(255,0,0,0.2);
          margin-bottom: 14px;
          gap: 16px;
        }

        .a601-title {
          margin: 0;
          font-size: 1.35rem;
          color: var(--color-neon-white, #fff0f0);
          text-shadow: 0 0 15px rgba(255,0,0,0.75);
          letter-spacing: 1px;
          font-family: "Orbitron","Noto Sans KR",sans-serif;
        }

        .a601-mini-btn {
          font-family: 'Orbitron', 'Noto Sans KR', sans-serif;
          padding: 10px 12px;
          background: linear-gradient(to bottom, #331111, #110505);
          border: 2px solid #552222;
          color: #fff;
          font-size: 0.9rem;
          cursor: pointer;
          border-bottom: 4px solid #000;
          box-shadow: 0 5px 10px rgba(0,0,0,0.5);
          transition: 0.1s;
          white-space: nowrap;
        }
        .a601-mini-btn:active {
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.5);
        }

        .a601-stack {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .a601-section {
          font-family: 'Orbitron', 'Noto Sans KR', sans-serif;
          background: rgba(20,0,0,0.6);
          border: 1px solid rgba(255,0,0,0.9);
          box-shadow: inset 0 0 30px rgba(255,0,0,0.2), 0 0 20px rgba(255,0,0,0.08);
          padding: 14px;
          min-height: 0;
        }

        .a601-section-title {
          font-family: 'Orbitron', 'Noto Sans KR', sans-serif;
          margin: 0 0 10px 0;
          font-size: 0.95rem;
          color: rgba(255,255,255,0.85);
          letter-spacing: 0.5px;
        }

        /* ✅ preview/오른쪽 패널 세로 중앙 맞춤 */
        .a601-split {
          display: grid;
          grid-template-columns: 1fr 360px;
          gap: 14px;
          align-items: center;
        }

        .a601-leftBox { min-height: 0; }

        .a601-video-box {
          width: 100%;
          aspect-ratio: 16 / 9;
          max-height: 260px;
          background: #000;
          border: 1px solid rgba(255,0,0,0.75);
          box-shadow: inset 0 0 20px rgba(0,0,0,0.7);
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .a601-video {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transform: scaleX(-1);
        }

        .a601-empty {
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0.25;
          color: rgba(255,255,255,0.85);
        }

        .a601-rightCol {
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          justify-content: center;
          min-height: 0;
        }

        .a601-controlRow {
          display: flex;
          gap: 10px;
          align-items: center;
          justify-content: space-between;
        }

        .a601-dropdown {
          position: relative;
          flex: 1;
          min-width: 0;
        }

        .a601-dropdown-btn {
          width: 100%;
          padding: 10px 12px;
          background: linear-gradient(to bottom, #331111, #110505);
          border: 2px solid #552222;
          color: rgba(255,255,255,0.9);
          cursor: pointer;
          border-bottom: 4px solid #000;
          box-shadow: 0 5px 10px rgba(0,0,0,0.5);
          transition: 0.1s;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          font-size: 0.9rem;
          min-width: 0;
        }
        .a601-dropdown-btn:active {
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.5);
        }

        .a601-dropdown-menu {
          position: absolute;
          top: calc(100% + 10px);
          right: 0;
          width: 100%;
          background: rgba(10,5,5,0.98);
          border: 1px solid rgba(255,0,0,0.45);
          box-shadow: 0 0 20px rgba(255,0,0,0.12), inset 0 0 18px rgba(0,0,0,0.75);
          z-index: 20;
          max-height: 220px;
          overflow: auto;
        }

        .a601-menu-item {
          width: 100%;
          text-align: left;
          padding: 10px 12px;
          border: none;
          background: transparent;
          color: rgba(255,255,255,0.85);
          cursor: pointer;
          font-size: 0.9rem;

          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .a601-menu-item:hover { background: rgba(255,0,0,0.12); }
        .a601-menu-item.active { color: #ff0000; background: rgba(255,0,0,0.18); }

        .a601-toggle-btn {
          width: 110px;
          padding: 10px 12px;
          background: linear-gradient(to bottom, #330000, #1a0000);
          border: 2px solid #552222;
          border-bottom: 4px solid #000;
          color: rgba(255,255,255,0.9);
          cursor: pointer;
          box-shadow: 0 5px 10px rgba(0,0,0,0.5);
          transition: 0.1s;
          text-align: center;
          user-select: none;
          white-space: nowrap;
        }
        .a601-toggle-btn:active {
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.5);
        }
        .a601-toggle-btn.on {
          background: linear-gradient(to bottom, #550000, #220000);
          border-color: rgba(255,0,0,0.95);
          text-shadow: 0 0 5px rgba(255,0,0,0.65);
        }

        .a601-meter {
          height: 45px;
          background: #000;
          border: 1px solid rgba(255,0,0,0.75);
          padding: 6px;
          box-shadow: inset 0 0 18px rgba(0,0,0,0.7);
        }

        .a601-meter-bar {
          height: 100%;
          background: linear-gradient(90deg, rgba(80,0,0,1), rgba(255,0,0,1));
          width: 0%;
          transition: width 120ms linear;
        }

        /* ✅ 모바일에서는 레이아웃 자체도 한 줄로 (scale + 구조 둘 다 적용) */
        @media (max-width: 900px) {
          .a601-split { grid-template-columns: 1fr; }
          .a601-toggle-btn { width: 120px; }
          .a601-dropdown-menu { width: 100%; }
        }
      `}</style>

      <div className="a601-modal-overlay" role="dialog" aria-modal="true">
        {/* ✅ viewport 측정용 wrapper */}
        <div
          ref={viewportRef}
          className="a601-viewport"
          style={{ ["--a601-scale"]: scale }}
        >
          {/* ✅ 스케일 점유 영역 */}
          <div className="a601-sizer">
            <div className="a601-terminal">
              <div className="a601-modal-header">
                <h2 className="a601-title">DEVICE SETUP</h2>
                <button
                  type="button"
                  className="a601-mini-btn"
                  onClick={handleCloseApply}
                >
                  CLOSE
                </button>
              </div>

              <div className="a601-stack">
                {/* CAMERA */}
                <div className="a601-section">
                  <div className="a601-section-title">CAMERA</div>

                  <div className="a601-split">
                    <div className="a601-leftBox">
                      <div className="a601-video-box">
                        {!videoEnabled ? (
                          <div className="a601-empty">
                            <VideoCameraAddOutlined style={{ fontSize: 52 }} />
                          </div>
                        ) : (
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="a601-video"
                          />
                        )}
                      </div>
                    </div>

                    <div className="a601-rightCol">
                      <div className="a601-controlRow">
                        <div className="a601-dropdown">
                          <button
                            type="button"
                            className="a601-dropdown-btn"
                            onClick={() => {
                              setShowVideoDevices((v) => !v);
                              setShowAudioDevices(false);
                            }}
                          >
                            <span
                              style={{
                                flex: 1,
                                minWidth: 0,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                textAlign: "left",
                              }}
                              title={getDeviceName(
                                selectedVideoDevice,
                                videoDevices,
                              )}
                            >
                              🎥{" "}
                              {getDeviceName(selectedVideoDevice, videoDevices)}
                            </span>
                            {showVideoDevices ? (
                              <UpOutlined />
                            ) : (
                              <DownOutlined />
                            )}
                          </button>

                          {showVideoDevices && (
                            <div className="a601-dropdown-menu">
                              {videoDevices.map((d) => (
                                <button
                                  key={d.deviceId}
                                  type="button"
                                  onClick={() =>
                                    handleVideoDeviceChange(d.deviceId)
                                  }
                                  className={`a601-menu-item ${
                                    selectedVideoDevice === d.deviceId
                                      ? "active"
                                      : ""
                                  }`}
                                  title={
                                    d.label ||
                                    `카메라 ${videoDevices.indexOf(d) + 1}`
                                  }
                                >
                                  {d.label ||
                                    `카메라 ${videoDevices.indexOf(d) + 1}`}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          className={`a601-toggle-btn ${videoEnabled ? "on" : ""}`}
                          onClick={() => {
                            setShowVideoDevices(false);
                            setVideoEnabled((v) => !v);
                          }}
                        >
                          {videoEnabled ? "CAM ON" : "CAM OFF"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* MIC */}
                <div className="a601-section">
                  <div className="a601-section-title">MIC</div>

                  <div className="a601-split">
                    <div className="a601-leftBox">
                      <div className="a601-meter">
                        <div
                          className="a601-meter-bar"
                          style={{ width: `${audioEnabled ? audioLevel : 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="a601-rightCol">
                      <div className="a601-controlRow">
                        <div className="a601-dropdown">
                          <button
                            type="button"
                            className="a601-dropdown-btn"
                            onClick={() => {
                              setShowAudioDevices((v) => !v);
                              setShowVideoDevices(false);
                            }}
                          >
                            <span
                              style={{
                                flex: 1,
                                minWidth: 0,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                textAlign: "left",
                              }}
                              title={getDeviceName(
                                selectedAudioDevice,
                                audioInputDevices,
                              )}
                            >
                              🎤{" "}
                              {getDeviceName(
                                selectedAudioDevice,
                                audioInputDevices,
                              )}
                            </span>
                            {showAudioDevices ? (
                              <UpOutlined />
                            ) : (
                              <DownOutlined />
                            )}
                          </button>

                          {showAudioDevices && (
                            <div className="a601-dropdown-menu">
                              {audioInputDevices.map((d) => (
                                <button
                                  key={d.deviceId}
                                  type="button"
                                  onClick={() =>
                                    handleAudioDeviceChange(d.deviceId)
                                  }
                                  className={`a601-menu-item ${
                                    selectedAudioDevice === d.deviceId
                                      ? "active"
                                      : ""
                                  }`}
                                  title={d.label || "마이크"}
                                >
                                  {d.label || "마이크"}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          className={`a601-toggle-btn ${audioEnabled ? "on" : ""}`}
                          onClick={() => {
                            setShowAudioDevices(false);
                            setAudioEnabled((v) => !v);
                          }}
                        >
                          {audioEnabled ? "MIC ON" : "MIC OFF"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {/* stack end */}
            </div>
            {/* terminal end */}
          </div>
          {/* sizer end */}
        </div>
        {/* viewport end */}
      </div>
    </>
  );
};
