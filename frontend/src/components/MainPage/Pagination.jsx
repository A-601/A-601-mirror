import { memo } from 'react';
import { Pagination } from 'antd';
import { createStyles } from 'antd-style';


const useStyles = createStyles(() => ({
  wrapper: {
    marginTop: '24px',
    display: 'flex',
    justifyContent: 'center',
    
    // 페이지 아이템 기본 스타일
    '.ant-pagination-item': {
      backgroundColor: 'transparent',
      border: '1px solid #FF0000',
      borderRadius: '4px',
      
      'a': {
        color: '#ffffff',
      },
      
      '&:hover': {
        borderColor: '#ff4444',
        backgroundColor: 'rgba(255, 0, 0, 0.15)',
        
        'a': {
          color: '#ff4444',
        },
      },
    },
    
    // 활성 페이지 스타일
    '.ant-pagination-item-active': {
      backgroundColor: '#870D0F',
      borderColor: '#FF0000',
      
      'a': {
        color: '#ffffff !important',
      },
      
      '&:hover': {
        backgroundColor: '#a01012',
        borderColor: '#ff4444',
      },
    },
    
    // 이전/다음 버튼 스타일
    '.ant-pagination-prev, .ant-pagination-next': {
      '.ant-pagination-item-link': {
        backgroundColor: 'transparent',
        border: '1px solid #FF0000',
        borderRadius: '4px',
        color: '#ffffff',
        
        '&:hover': {
          borderColor: '#ff4444',
          color: '#ff4444',
          backgroundColor: 'rgba(255, 0, 0, 0.15)',
        },
      },
    },
    
    // 비활성화 상태 (첫 페이지의 prev, 마지막 페이지의 next)
    '.ant-pagination-disabled': {
      '.ant-pagination-item-link': {
        borderColor: '#4b5563 !important',
        color: '#4b5563 !important',
        cursor: 'not-allowed',
        
        '&:hover': {
          borderColor: '#4b5563 !important',
          color: '#4b5563 !important',
          backgroundColor: 'transparent !important',
        },
      },
    },
    
    // 점프(...) 스타일
    '.ant-pagination-jump-prev, .ant-pagination-jump-next': {
      '.ant-pagination-item-container': {
        '.ant-pagination-item-ellipsis': {
          color: '#9ca3af !important',
        },
        '.ant-pagination-item-link-icon': {
          color: '#FF0000 !important',
        },
      },
    },
  },
}));

/**
 * 커스텀 스타일이 적용된 Pagination 컴포넌트
 * 
 * @param {number} current - 현재 페이지 (1-based)
 * @param {number} total - 전체 아이템 수
 * @param {number} pageSize - 페이지당 아이템 수
 * @param {function} onChange - 페이지 변경 핸들러 (page: number) => void
 * 
 * @optimization
 * - React.memo로 감싸서 props 변경 시에만 리렌더링
 * - 부모 컴포넌트에서 useCallback과 함께 사용하면 효과적
 */
const StyledPagination = memo(({ current, total, pageSize, onChange }) => {
  const { styles } = useStyles();

  return (
    <div className={styles.wrapper}>
      <Pagination
        current={current}
        total={total}
        pageSize={pageSize}
        onChange={onChange}
        showSizeChanger={false}  // 페이지 크기 변경 옵션 숨김
        showQuickJumper={false}  // 빠른 이동 입력창 숨김
      />
    </div>
  );
});

//이건 devtools에서 컴포넌트 이름 확인하기위해.
StyledPagination.displayName = 'StyledPagination';

export default StyledPagination;
