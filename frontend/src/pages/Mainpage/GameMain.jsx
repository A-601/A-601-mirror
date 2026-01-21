/* 
- searchKeyword 상태 추가
- SearchInput과 RoomListContainer 간 데이터 연결
- handleSearch 핸들러로 검색어 상태 업데이트 by혜진. 1.20.*/


import { useState, useCallback } from 'react';
import RoomListContainer from '../../containers/RoomListContainer';
import SearchInput from '../../components/MainPage/Input';
import CreateRoomBtn from '../../components/MainPage/CreateRoomBtn';
import QuickStartBtn from '../../components/MainPage/QuickStartBtn';
import PrimeBtn from '../../components/common/PrimeBtn';

import Header from '../../components/common/Header';
import CreateRoomModal from '../../components/modal/createRoomModal';
import RuleModal from '../../components/modal/ruleModal';

/**
 * 게임 메인 페이지
 * 
 * 검색 상태를 관리하고 하위 컴포넌트에 전달
 */
export default function GameMain() {
  // 검색 키워드 상태
  const [searchKeyword, setSearchKeyword] = useState('');

  const [refreshKey, setRefreshKey] = useState(0);

  const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false);
  const [isRuleOpen, setIsRuleOpen] = useState(false);

  /**
   * 검색 실행 핸들러
   * SearchInput에서 호출됨
   */
  const handleSearch = useCallback((keyword) => {
    setSearchKeyword(keyword);
    
    // TODO: API 연동 시 여기서 검색 API 호출
    // GET /rooms/search?title={keyword}&page=1
    console.log('검색 키워드:', keyword);
  }, []);

  const handleRoomCreated = useCallback(() => {
    setIsCreateRoomOpen(false);       
    setRefreshKey((v) => v + 1);       
  }, []);

  return (
    <div className="min-h-screen bg-space-dark flex flex-col items-center justify-center">
      <Header/>
      {/* 상단 컨트롤 영역 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 12,
          padding: '16px 0',
        }}
      >
        <SearchInput onSearch={handleSearch} />
        <QuickStartBtn label="빠른참가하기" color="#870D0F" />
        <CreateRoomBtn
          label="방 생성하기"
          color="#870D0F"
          onClick={() => setIsCreateRoomOpen(true)}
        />
        <PrimeBtn
          label="룰"
          color="#870D0F"
          onClick={() => setIsRuleOpen(true)}
        />

      </div>

      {/* 방 목록 */}
      <RoomListContainer searchKeyword={searchKeyword} refreshKey={refreshKey} />

      {/* 방 생성 모달 */}
      <CreateRoomModal
        isOpen={isCreateRoomOpen}
        onClose={() => setIsCreateRoomOpen(false)}
        onCreated={handleRoomCreated}
      />

      <RuleModal
        isOpen={isRuleOpen}
        onClose={() => setIsRuleOpen(false)}
      />

    </div>
  );
}
