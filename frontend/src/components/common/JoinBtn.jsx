
const JoinBtn = ({ status }) => {
    return (
     <button
          style={{
            padding: '8px 24px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: status === 'WAITING' ? '#dc2626' : '#4b5563',
            color: 'white',
            fontWeight: 'bold',
            cursor: status === 'WAITING' ? 'pointer' : 'not-allowed',
            transition: 'all 0.2s',
          }}
          disabled={status !== 'WAITING'}
        >
          {status === 'WAITING' ? '승선' : status === 'INGAME' ? '진행중' : '만원'}
        </button>
    );
}; 

export default JoinBtn;


