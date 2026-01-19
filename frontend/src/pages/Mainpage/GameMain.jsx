import RoomList from "../../containers/RoomListContainer";
import SearchInput from "../../components/common/Input";
import PrimeBtn from "../../components/common/PrimeBtn";

export default function GameMain() {
  return (
    <>
     <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              background : '#ffffff',
              gap: 12,
              padding: '16px 0',
            }}
          >
            
          </div> 
    <div className="min-h-screen bg-space-dark flex items-center justify-center">
     <div
            style={{
              display: 'flex',
              justifyContent: 'center',
            //   background : '#ffffff',
              gap: 12,
              padding: '16px 0',
            }}
          ><SearchInput/>
          <PrimeBtn label="빠른참가하기" color="#870D0F"/>
          <PrimeBtn label="방 생성하기" color="#870D0F"/>
          <PrimeBtn label="룰" color="#870D0F"/>
          </div>
     <RoomList></RoomList>
    </div></>
  );
}