// myprofile
import ModalSquare from "../../components/mypage/modalSquare";
import MypageForm from "../../components/mypage/MypageForm";
import MypageBackground from "./mypageBackground";

export default function Mypage() {
  return (
    <MypageBackground>
      <div className="w-full h-full flex items-center justify-center">
        <div
          style={{
            transformOrigin: "center center",
          }}
        >
          <ModalSquare>
            <MypageForm />
          </ModalSquare>
        </div>
      </div>
    </MypageBackground>
  );
}
