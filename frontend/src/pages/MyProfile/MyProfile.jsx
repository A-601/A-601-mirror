//myprofile
import MypageForm from '../../components/mypage/MypageForm'
import MainBackground from '../../components/common/mainBackground'
import ModalSquare from '../../components/mypage/modalSquare'
import Header from '../../components/common/Header';
export default function Mypage(){


    return(
        <MainBackground>
            <Header/>
            <ModalSquare>
                <MypageForm/>
            </ModalSquare>
        </MainBackground>
    )
}