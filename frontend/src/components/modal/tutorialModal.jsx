import ModalSquare from '../../components/mypage/modalSquare'

export default function TutorialModal({ isOpen, onClose }) {
    if (!isOpen) return null

    const videoId = "XYAlAvIkv60"

    const buttonStyle = `
        w-[200px] h-[55px] rounded-[10px]
        border border-[#ff1c1c]
        text-white text-[28px] font-bold
        bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
        shadow-[0_0_25px_rgba(255,0,0,0.5)]
        transition-all hover:scale-105 hover:brightness-125 active:scale-95
    `

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
            {/* ModalSquare 내부의 padding을 무시하기 위해 overflow-hidden 추가 */}
            <ModalSquare className="p-0 overflow-hidden rounded-[32px]">
            <div className="w-full h-full flex flex-col">

                {/* 영상 */}
                <div
                className="relative w-full overflow-hidden bg-black !mt-2"
                style={{ paddingTop: "56.25%" }}
                >
                <iframe
                    className="absolute inset-0 w-full h-full"
                    src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&playsinline=1&rel=0`}
                    title="Tutorial video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                />
                </div>

                {/* 버튼 */}
                <div className="flex-1 flex items-center justify-center py-6">
                <button
                    type="button"
                    className={buttonStyle}
                    onClick={onClose}
                >
                    넘어가기
                </button>
                </div>

            </div>
            </ModalSquare>

        </div>
    )
}