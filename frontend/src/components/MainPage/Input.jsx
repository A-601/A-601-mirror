// src/components/MainPage/Input.jsx
import { memo, useCallback } from 'react';
import { Input } from 'antd';
import { createStyles } from 'antd-style';

const { Search } = Input;

/**
 * 프로젝트 테마에 맞춘 Search Input 스타일
 */
const useStyles = createStyles(() => ({
  searchWrapper: {
    width: 400,
    
    // antd Input 스타일 오버라이드
    '.ant-input-wrapper': {
      '.ant-input': {
        backgroundColor: 'rgba(26, 10, 10, 0.8)',
        border: '1px solid #FF0000',
        borderRight: 'none',
        borderRadius: '8px 0 0 8px',
        color: '#ffffff',
        fontSize: '14px',
        padding: '8px 16px',
        height: '44px',
        
        '&::placeholder': {
          color: '#9ca3af',
        },
        
        '&:focus': {
          borderColor: '#ff4444',
          boxShadow: '0 0 8px rgba(255, 0, 0, 0.3)',
        },
        
        '&:hover': {
          borderColor: '#ff4444',
        },
      },
      
      // 검색 버튼 스타일
      '.ant-input-search-button': {
        backgroundColor: '#870D0F',
        border: '1px solid #FF0000',
        borderRadius: '0 8px 8px 0',
        height: '44px',
        width: '50px',
        
        '&:hover': {
          backgroundColor: '#a01012 !important',
          borderColor: '#ff4444 !important',
        },
        
        '.anticon': {
          color: '#ffffff',
          fontSize: '18px',
        },
      },
    },
    
    // filled variant 스타일
    '.ant-input-outlined': {
      backgroundColor: 'rgba(26, 10, 10, 0.8)',
    },
  },
}));

/**
 * 방 검색 Input 컴포넌트
 * 
 * @param {function} onSearch - 검색 실행 핸들러 (keyword: string) => void
 * @param {boolean} loading - 검색 중 로딩 상태
 * 
 * @apiEndpoint GET /rooms/search?title={keyword}&page={page}
 */
const SearchInput = memo(({ onSearch, loading = false }) => {
  const { styles } = useStyles();
  
  /**
   * 검색 실행 핸들러
   * Enter 키 또는 검색 버튼 클릭 시 호출
   */
  const handleSearch = useCallback((value) => {
    const keyword = value.trim();
    
    if (onSearch) {
      onSearch(keyword);
    }
  }, [onSearch]);

  return (
    <div className={styles.searchWrapper}>
      <Search
        placeholder="방 이름을 입력하세요"
        allowClear
        enterButton
        size="large"
        loading={loading}
        onSearch={handleSearch}
      />
    </div>
  );
});

SearchInput.displayName = 'SearchInput';

export default SearchInput;
