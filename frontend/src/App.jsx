import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/useAuthStore';
import Login from './pages/Login';
import RoomList from './pages/RoomList';
import GameRoom from './pages/GameRoom';
import TestLiveKit from './pages/TestLiveKit';
import './App.css';

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? children : <Navigate to='/login' replace />;
};

function Home() {
  return <Navigate to='/login' replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path='/login' element={<Login />} />
        
        {/* Protected Routes */}
        <Route 
          path='/rooms' 
          element={
            <ProtectedRoute>
              <RoomList />
            </ProtectedRoute>
          } 
        />
        <Route 
          path='/game/:roomId' 
          element={
            <ProtectedRoute>
              <GameRoom />
            </ProtectedRoute>
          } 
        />
        
        {/* Redirects */}
        <Route path='/' element={<Home />} />
        
        {/* Original Test Route */}
        <Route path='/test/livekit' element={<TestLiveKit />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
