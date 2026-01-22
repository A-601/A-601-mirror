import { memo, useCallback } from 'react'
import { Input } from 'antd'
import { createStyles } from 'antd-style'

const { Search } = Input

const useStyles = createStyles(() => ({
  searchWrapper: {
    width: 400,

    /* 전체 Search wrapper */
    '.ant-input-group-wrapper': {
      width: '100%',
    },

    /* 입력 영역 */
    '.ant-input-affix-wrapper': {
      backgroundColor: 'rgba(26, 10, 10, 0.8)',
      border: '1px solid #FF0000',
      borderRight: 'none',
      borderRadius: '8px 0 0 8px',
      height: '44px',
      padding: '0 16px',
      display: 'flex',
      alignItems: 'center',

      '&:hover': {
        borderColor: '#ff4444',
      },

      '&.ant-input-affix-wrapper-focused': {
        borderColor: '#ff4444',
        boxShadow: '0 0 8px rgba(255, 0, 0, 0.3)',
      },

      'input.ant-input': {
        backgroundColor: 'transparent',
        color: '#ffffff',
        fontSize: '14px',
        height: '42px',
        padding: 0,

        '&::placeholder': {
          color: '#9ca3af',
        },
      },
    },

    /**
     * 검색 버튼 (enterButton)
     * - && 로 wrapper 클래스 중복 → specificity 상승
     * - 기본 상태에도 !important 적용
     * - 구조/클래스 케이스를 여러 개 묶어서 커버
     */
    '&& .ant-input-group-addon .ant-btn, && .ant-btn.ant-input-search-button, && .ant-input-search-button': {
      backgroundColor: '#870D0F !important',
      background: '#870D0F !important',
      border: '1px solid #FF0000 !important',
      borderLeft: '1px solid #FF0000 !important',
      borderRadius: '0 8px 8px 0 !important',
      height: '44px !important',
      width: '50px !important',
      padding: '0 !important',
      boxShadow: 'none !important',
      color: '#ffffff !important',

      '&:hover': {
        backgroundColor: '#a01012 !important',
        background: '#a01012 !important',
        borderColor: '#ff4444 !important',
      },

      '&:active': {
        backgroundColor: '#7a0b0d !important',
        background: '#7a0b0d !important',
      },

      '.anticon': {
        color: '#ffffff !important',
        fontSize: '18px !important',
      },
    },

    /* primary 케이스를 별도로 더 강하게 한 번 더 커버 */
    '&& .ant-input-group-addon .ant-btn-primary': {
      backgroundColor: '#870D0F !important',
      background: '#870D0F !important',
      border: '1px solid #FF0000 !important',
      borderRadius: '0 8px 8px 0 !important',
      boxShadow: 'none !important',
      color: '#ffffff !important',

      '&:hover': {
        backgroundColor: '#a01012 !important',
        background: '#a01012 !important',
        borderColor: '#ff4444 !important',
      },
    },
  },
}))

const SearchInput = memo(({ onSearch, loading = false }) => {
  const { styles } = useStyles()

  const handleSearch = useCallback(
    (value) => {
      const keyword = value.trim()
      if (onSearch) onSearch(keyword)
    },
    [onSearch]
  )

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
  )
})

SearchInput.displayName = 'SearchInput'
export default SearchInput
