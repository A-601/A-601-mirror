import { useState, useRef, useEffect } from "react";
import { CloseOutlined, DownOutlined, UpOutlined, VideoCameraAddOutlined } from '@ant-design/icons';

export const DeviceSettingModal = ({ isOpen, onClose, onComplete }) => {
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  //기기 목록 및 선택
  const [videoDevices, setVideoDevices] = useState([]);
  const [audioInputDevices, setAudioInputDevices] = useState([]);
  const [selectedVideoDevice, setSelectedVideoDevice] = useState(null);
  const [selectedAudioDevice, setSelectedAudioDevice] = useState(null);

  // 드롭다운 상태
  const [showVideoDevices, setShowVideoDevices] = useState(false);
  const [showAudioDevices, setShowAudioDevices] = useState(false);
  
  const videoRef = useRef(null);
  const videoStreamRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);

// 기기 목록 가져오기
  useEffect(() => {
    if (!isOpen) return;

    const getDevices = async () => {
      try {
        // 권한 요청을 위해 먼저 스트림 얻기
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        stream.getTracks().forEach(track => track.stop());

        // 기기 목록 가져오기
        const devices = await navigator.mediaDevices.enumerateDevices();
        
        const videoInputs = devices.filter(device => device.kind === 'videoinput');
        const audioInputs = devices.filter(device => device.kind === 'audioinput');
        
        setVideoDevices(videoInputs);
        setAudioInputDevices(audioInputs);
        
        // 기본 기기 선택
        if (videoInputs.length > 0 && !selectedVideoDevice) {
          setSelectedVideoDevice(videoInputs[0].deviceId);
        }
        if (audioInputs.length > 0 && !selectedAudioDevice) {
          setSelectedAudioDevice(audioInputs[0].deviceId);
        }
        
        // console.log('📹 비디오 기기:', videoInputs);
        // console.log('🎤 오디오 기기:', audioInputs);
      } catch (error) {
        console.error('❌ 기기 목록 가져오기 실패:', error);
      }
    };

    getDevices();
  }, [isOpen]);


  // ⭐ 비디오 스트림 시작/중지
  useEffect(() => {
    if (!isOpen) return;

    const startVideo = async () => {
      if (videoEnabled && videoRef.current && selectedVideoDevice) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: true,
            audio: false 
          });
          
          videoStreamRef.current = stream;
          videoRef.current.srcObject = stream;
          // console.log('📹 카메라 시작');
        } catch (error) {
          console.error('❌ 카메라 접근 실패:', error);
          alert('카메라 접근 권한이 필요합니다.');
          setVideoEnabled(false);
        }
      } else {
        // 비디오 중지
        if (videoStreamRef.current) {
          videoStreamRef.current.getTracks().forEach(track => track.stop());
          videoStreamRef.current = null;
          if (videoRef.current) {
            videoRef.current.srcObject = null;
          }
          // console.log('📹 카메라 중지');
        }
      }
    };

    startVideo();

    return () => {
      if (videoStreamRef.current) {
        videoStreamRef.current.getTracks().forEach(track => track.stop());
        videoStreamRef.current = null;
      }
    };
  }, [videoEnabled, selectedVideoDevice, isOpen]);

  // ⭐ 오디오 레벨 측정
  useEffect(() => {
    if (!isOpen) return;

    const startAudio = async () => {
      if (audioEnabled) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            audio: true,
            video: false 
          });

          audioStreamRef.current = stream;

          const audioContext = new (window.AudioContext || window.webkitAudioContext)();
          const analyser = audioContext.createAnalyser();
          const microphone = audioContext.createMediaStreamSource(stream);
          
          analyser.fftSize = 256;
          microphone.connect(analyser);

          audioContextRef.current = audioContext;
          analyserRef.current = analyser;

          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateLevel = () => {
            analyser.getByteFrequencyData(dataArray);
            const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
            setAudioLevel(Math.min(100, (average / 255) * 100));
            animationFrameRef.current = requestAnimationFrame(updateLevel);
          };

          updateLevel();
          // console.log('🎤 오디오 시작');
        } catch (error) {
          console.error('❌ 마이크 접근 실패:', error);
          alert('마이크 접근 권한이 필요합니다.');
          setAudioEnabled(false);
        }
      } else {
        // 오디오 중지
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach(track => track.stop());
          audioStreamRef.current = null;
        }
        setAudioLevel(0);
        // console.log('🎤 오디오 중지');
      }
    };

    startAudio();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach(track => track.stop());
        audioStreamRef.current = null;
      }
    };
  }, [audioEnabled, selectedAudioDevice, isOpen]);

    // 비디오 기기 변경
  const handleVideoDeviceChange = async (deviceId) => {
    setSelectedVideoDevice(deviceId);
    setShowVideoDevices(false);
    
    // 비디오가 켜져있으면 스트림 재시작
    if (videoEnabled && videoStreamRef.current) {
      videoStreamRef.current.getTracks().forEach(track => track.stop());
      // useEffect가 자동으로 새 스트림 시작
    }
  };

  // 오디오 기기 변경
  const handleAudioDeviceChange = async (deviceId) => {
    setSelectedAudioDevice(deviceId);
    setShowAudioDevices(false);
    
    // 오디오가 켜져있으면 스트림 재시작
    if (audioEnabled && audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(track => track.stop());
      // useEffect가 자동으로 새 스트림 시작
    }
  };

  // 기기 이름 가져오기
  const getDeviceName = (deviceId, devices) => {
    const device = devices.find(d => d.deviceId === deviceId);
    return device?.label || '기본 기기';
  };

  if (!isOpen) return null;

return (
  <div className="!fixed !inset-0 !z-[9999] !flex !items-center !justify-center !bg-black/90 !backdrop-blur-md !p-6">
    <div className="!relative !w-[700px] !min-h-[650px] !bg-[#0c0713e6] !rounded-[40px] !border-2 !border-solid !border-[#ff0000] !shadow-[0px_0px_50px_rgba(255,0,0,0.4)] !flex !flex-col !items-center !px-12 !py-12 !box-border">
      
      {/* 타이틀 */}
      <div className="!mb-12 !px-10 !py-1.5 !border !border-[#ff0000]/40 !rounded-full !bg-[#1a0b0b]">
        <span className="!text-white !text-[18px] !font-bold !tracking-[0.3em] !uppercase">
          기기세팅
        </span>
      </div>

      <div className="!w-full !flex !flex-col !gap-10 !mb-auto">
        {/* 비디오 섹션 */}
        <div className="!flex !items-center !gap-6">
          <div className="!flex-1 !aspect-video !bg-[#000] !rounded-[24px] !flex !items-center !justify-center !relative !border-2 !border-solid !border-[#ff0000]/50 !overflow-hidden !shadow-2xl">
            {!videoEnabled ? (
              <div className="!relative !flex !items-center !justify-center !opacity-10">
                <VideoCameraAddOutlined className="!text-white !text-6xl" />
                <div className="!absolute !w-16 !h-[1px] !bg-red-600 !rotate-45" />
              </div>
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="!w-full !h-full !object-cover"
                style={{ transform: 'scaleX(-1)' }}
              />
            )}
          </div>

          {/* 비디오 제어 */}
          <div className="!flex !flex-col !gap-3">
            <button
              onClick={() => setVideoEnabled(!videoEnabled)}
              className={`!w-[140px] !h-[60px] !rounded-xl !border !transition-all !duration-300 !flex !flex-col !items-center !justify-center !shrink-0
                ${videoEnabled ? '!border-[#ff0000] !bg-[#ff000015] !shadow-[0_0_20px_rgba(255,0,0,0.2)]' : '!border-white/10 !bg-white/5 hover:!bg-white/10'}`}
            >
              <span className="!text-white/30 !text-[9px] !font-bold !tracking-tighter !mb-1">CAMERA</span>
              <span className={`!text-[18px] !font-black ${videoEnabled ? '!text-[#ff0000]' : '!text-white/30'}`}>
                {videoEnabled ? "ON" : "OFF"}
              </span>
            </button>

            {/* 카메라 기기 선택 드롭다운 */}
            <div className="!relative">
              <button
                onClick={() => setShowVideoDevices(!showVideoDevices)}
                className="!w-[140px] !h-[32px] !rounded-lg !border !border-white/20 !bg-white/5 hover:!bg-white/10 !transition-all !flex !items-center !justify-between !px-3 !gap-2"
              >
                <span className="!text-white/60 !text-[10px] !truncate !flex-1 !text-left">
                  {getDeviceName(selectedVideoDevice, videoDevices)}
                </span>
                {showVideoDevices ? <UpOutlined className="!text-white/60 !text-[9px]" /> 
                : <DownOutlined className="!text-white/60 !text-[9px]" />}
              </button>

              {showVideoDevices && (
                <div className="!absolute !top-full !mt-2 !w-[200px] !bg-[#1a0b0b] !border !border-[#ff0000]/40 !rounded-lg !overflow-hidden !shadow-lg !z-10 !right-0">
                  {videoDevices.map((device) => (
                    <button
                      key={device.deviceId}
                      onClick={() => handleVideoDeviceChange(device.deviceId)}
                      className={`!w-full !px-4 !py-3 !text-left !text-[11px] !transition-all
                        ${selectedVideoDevice === device.deviceId 
                          ? '!bg-[#ff0000]/20 !text-[#ff0000]' 
                          : '!text-white hover:!bg-white/10'}`}
                    >
                      {device.label || `카메라 ${videoDevices.indexOf(device) + 1}`}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

          
<div className="!flex !items-start !gap-6">
            <div className="!flex-1 !h-[60px] !bg-[#000] !rounded-[18px] !border-2 !border-[#ff0000]/50 !p-1.5">
              <div className="!h-full !bg-gradient-to-r !from-[#500] !to-[#f00] !rounded-[12px] !transition-all" style={{ width: `${audioLevel}%` }} />
            </div>

            <div className="!flex !flex-col !gap-3">
              <button
                onClick={() => setAudioEnabled(!audioEnabled)}
                className={`!w-[140px] !h-[60px] !rounded-xl !border !transition-all ${audioEnabled ? '!border-[#ff0000] !bg-[#ff000015]' : '!border-white/10 !bg-white/5'}`}
              >
                <div className="!text-white/30 !text-[9px] !font-bold">MIC</div>
                <div className={`!text-[20px] !font-black ${audioEnabled ? '!text-[#ff0000]' : '!text-white/30'}`}>
                  {audioEnabled ? "ON" : "OFF"}
                </div>
              </button>

              <div className="!relative">
                <button
                  onClick={() => setShowAudioDevices(!showAudioDevices)}
                  className="!w-[140px] !h-[36px] !rounded-lg !border !border-white/20 !bg-white/5 !flex !items-center !justify-between !px-3"
                >
                  <span className="!text-white/60 !text-[10px] !truncate !text-left !flex-1">
                    {getDeviceName(selectedAudioDevice, audioInputDevices)}
                  </span>
                  {showAudioDevices ? <UpOutlined className="!text-white/60 !text-[9px]" /> : <DownOutlined className="!text-white/60 !text-[9px]" />}
                </button>
                {showAudioDevices && (
                  <div className="!absolute !bottom-full !mb-2 !right-0 !w-[200px] !bg-[#1a0b0b] !border !border-[#ff0000]/40 !rounded-lg !z-20">
                    {audioInputDevices.map(d => (
                      <button 
                        key={d.deviceId} 
                        onClick={() => handleAudioDeviceChange(d.deviceId)} 
                        className={`!w-full !px-4 !py-3 !text-left !text-[11px] !transition-all
                          ${selectedAudioDevice === d.deviceId 
                            ? '!bg-[#ff0000]/20 !text-[#ff0000]' 
                            : '!text-white hover:!bg-white/10'}`}
                      >
                        {d.label || '마이크'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

      {/* 완료 버튼 */}
      <div className="!mt-12 !flex !items-center !justify-center">
        <button
          onClick={() => onComplete && onComplete({ 
            videoEnabled, 
            audioEnabled,
            selectedVideoDevice,
            selectedAudioDevice
          })}
          className="
            !w-[220px] !h-[64px] !rounded-[18px] 
            !border !border-[#ff1c1c] 
            !text-white !text-[22px] !font-black
            !bg-[radial-gradient(circle_at_center,rgba(255,0,0,1)_0%,rgba(137,3,9,1)_45%,rgba(12,7,19,1)_100%)]
            !shadow-[0_0_30px_rgba(255,0,0,0.3)]
            !transition-all !duration-200 hover:!scale-105 active:!scale-95
          "
        >
          완료
        </button>
      </div>
    </div>
  </div>
);
};