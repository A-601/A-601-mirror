const CreateRoomBtn = ({ icon, label, color, primary, onClick }) => (
  <button
    onClick={onClick}
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '12px 20px',
      background: primary ? color : '#870D0F',
      border: `2px solid ${color}`,
      borderRadius: 8,
      color: '#fff',
      fontSize: 20,
      fontWeight: 500,
      cursor: 'pointer',
      transition: 'all 0.2s',
    }}
  >
    {icon}
    {label}
  </button>
);

export default CreateRoomBtn