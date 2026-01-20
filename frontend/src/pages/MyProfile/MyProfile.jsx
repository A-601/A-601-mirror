//myprofile
import MypageForm from '../../components/mypage/MypageForm'
import MainBackground from '../../components/common/mainBackground'
import ModalSquare from '../../components/common/modalSquare'

export default function Mypage(){


    return(
        <MainBackground>
            <ModalSquare>
                <MypageForm/>
            </ModalSquare>
        </MainBackground>
    )
}