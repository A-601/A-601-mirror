import RoomList from "../../components/MainPage/RoomList";

export default function GameMain() {
  return (
    <div className="min-h-screen bg-space-dark flex items-center justify-center">
      {/* <h1 className="text-white text-2xl p-8">게임 메인 ss페이지</h1> */}
     <RoomList></RoomList>
    </div>
  );
}