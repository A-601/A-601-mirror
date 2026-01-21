import ModalSquare from '../../components/mypage/modalSquare'

export default function TutorialModal({ isOpen, onClose }) {
    if (!isOpen) return null

    const videoId = "3qdfKrNc8qw"
    const playlistId = "RD3qdfKrNc8qw"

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
        <ModalSquare>
            <div className="w-full flex flex-col items-center gap-[30px]">

            {/* 유튜브 영상 */}
            <div
                className="relative w-full overflow-hidden rounded-xl bg-black"
                style={{ paddingTop: "56.25%" }}
            >
                <iframe
                className="absolute inset-0 h-full w-full"
                src={`https://www.youtube.com/embed/${videoId}?list=${playlistId}&autoplay=1&mute=1&playsinline=1&rel=0`}
                title="Tutorial video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                />
            </div>

            {/* 넘어가기 버튼 */}
            <button
                type="button"
                className={`${buttonStyle} mt-[45px]`}
                onClick={onClose}
            >
                넘어가기
            </button>

            </div>
        </ModalSquare>
        </div>
    )
}
