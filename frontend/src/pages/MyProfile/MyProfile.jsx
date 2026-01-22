// myprofile
import MypageForm from '../../components/mypage/MypageForm'
import MainBackground from '../../components/common/mainBackground'
import ModalSquare from '../../components/mypage/modalSquare'

export default function Mypage() {
    return (
        <MainBackground>
        <div className="w-full h-full flex items-center justify-center">
            <div
            style={{
                transform: 'scale(0.8)',
                transformOrigin: 'center center',
            }}
            >
            <ModalSquare>
                <MypageForm />
            </ModalSquare>
            </div>
        </div>
        </MainBackground>
    )
}
