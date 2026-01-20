import { createStyles } from 'antd-style';

const useStyles = createStyles(() => ({
  container: {
    width: '100%',
    maxWidth: '1200px',
    minWidth: '800px',
    // backgroundColor: '#0a0a1a',
    borderRadius: '12px',
    padding: '24px',
    borderColor: '#FF0000',
    boxShadow: '0 2px 8px #FF0000',
    
  },
}));

/**
 * 방 목록 전체를 감싸는 컨테이너
 */
const RoomListWrapper = ({ children }) => {
  const { styles } = useStyles();

  return (
    <div className={styles.container}>
      {children}
    </div>
  );
};

export default RoomListWrapper;