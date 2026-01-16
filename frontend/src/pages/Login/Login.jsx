// src/pages/Auth/Login.jsx
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();

  const handleLogin = () => {
    // TODO: 실제 로그인 API 연동
    navigate('/main');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-space-dark">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-neon-cyan mb-8">LOGIN</h1>
        <button
          onClick={handleLogin}
          className="px-8 py-3 bg-neon-cyan text-space-dark rounded-lg font-bold hover:bg-neon-cyan/80 transition"
        >
          임시 로그인 (개발용)
        </button>
      </div>
    </div>
  );
}