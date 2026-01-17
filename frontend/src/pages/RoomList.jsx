import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import useAuthStore from '../store/useAuthStore';

export default function RoomList() {
  const [rooms, setRooms] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [searchTitle, setSearchTitle] = useState('');
  
  // Create Room Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [newRoomPassword, setNewRoomPassword] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [isPrivate, setIsPrivate] = useState(false);

  // Private Room Join State
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [joinPassword, setJoinPassword] = useState('');

  const navigate = useNavigate();
  const { logout, user } = useAuthStore();

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const endpoint = searchTitle 
        ? `/rooms/search?title=${searchTitle}&page=${page}`
        : `/rooms/list?page=${page}`;
      
      const res = await api.get(endpoint);
      // Adjusted based on RoomListResponse structure
      setRooms(res.data.content || []);
    } catch (error) {
      console.error('Failed to fetch rooms', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, [page]); // Re-fetch on page change

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/rooms', {
        title: newRoomTitle,
        pin: isPrivate ? newRoomPassword : null, // 'pin' instead of 'password' for creation
        maxUsers: parseInt(maxPlayers), // 'maxUsers' instead of 'maxPlayers'
        isPrivate: isPrivate,
        // roomType removed
      });
      setIsModalOpen(false);
      setNewRoomTitle('');
      setNewRoomPassword(''); // Clear state
      
      // Auto-join the created room
      const createdRoomId = res.data.roomId;
      if (createdRoomId) {
          navigate(`/game/${createdRoomId}`, { 
              state: { password: isPrivate ? newRoomPassword : null } 
          });
      } else {
        fetchRooms();
      }

    } catch (error) {
      alert('방 생성 실패: ' + (error.response?.data?.message || '알 수 없는 오류'));
    }
  };

  const handleJoinAttempt = async (room) => {
    if (room.isPrivate) {
      setSelectedRoomId(room.roomId);
      setJoinModalOpen(true);
    } else {
      enterRoom(room.roomId);
    }
  };

  const handlePrivateJoinSubmit = async () => {
    enterRoom(selectedRoomId, joinPassword);
  };

  const enterRoom = async (roomId, password = null) => {
    try {
      // Check join capability first (optional, but good UX)
      // Or directly navigate and let the GameRoom component handle the actual join call
      // Navigation state can pass the password
      navigate(`/game/${roomId}`, { state: { password } });
    } catch (error) {
      alert('입장 실패');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">🎮 Game Rooms</h1>
          <div className="flex items-center gap-4">
             {user && (
               <div className="text-sm bg-gray-800 px-3 py-1 rounded-full border border-gray-700">
                 PassPort: <span className="font-bold text-yellow-400">{user.nickname}</span>
               </div>
             )}
             <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded font-bold"
            >
              + Create Room
            </button>
            <button 
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded font-bold"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="flex gap-2 mb-6">
          <input 
            type="text" 
            placeholder="Search rooms..." 
            value={searchTitle}
            onChange={(e) => setSearchTitle(e.target.value)}
            className="flex-1 p-3 rounded bg-gray-800 border border-gray-700 focus:outline-none"
            onKeyDown={(e) => e.key === 'Enter' && fetchRooms()}
          />
          <button onClick={fetchRooms} className="bg-blue-600 px-6 py-2 rounded font-bold">Search</button>
        </div>

        {/* Room List Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
             <p className="text-center col-span-full">Loading rooms...</p>
          ) : rooms.length > 0 ? (
            rooms.map((room) => (
              <div key={room.roomId} className="bg-gray-800 p-6 rounded-lg shadow-lg hover:bg-gray-750 transition border border-gray-700">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold truncate pr-4">{room.title}</h3>
                  {room.isPrivate && <span className="bg-yellow-600 text-xs px-2 py-1 rounded">🔒</span>}
                </div>
                <div className="text-gray-400 text-sm mb-4">
                  <p>ID: {room.roomId}</p>
                  <p>Players: {room.currUsers} / {room.maxUsers}</p>
                  <p>Status: {room.status}</p>
                </div>
                <button 
                  onClick={() => handleJoinAttempt(room)}
                  disabled={room.status === 'PLAYING' || room.currUsers >= room.maxUsers}
                  className={`w-full py-2 rounded font-bold ${
                    room.status === 'PLAYING' || room.currUsers >= room.maxUsers 
                    ? 'bg-gray-600 cursor-not-allowed' 
                    : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {room.status === 'PLAYING' ? 'Game in Progress' : 'Join Game'}
                </button>
              </div>
            ))
          ) : (
            <p className="text-center col-span-full text-gray-400">No rooms found.</p>
          )}
        </div>

        {/* Create Room Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-gray-800 p-8 rounded-lg w-96 border border-gray-600">
              <h2 className="text-2xl font-bold mb-4">Create New Room</h2>
              <form onSubmit={handleCreateRoom} className="space-y-4">
                <input 
                  type="text" 
                  placeholder="Room Title" 
                  value={newRoomTitle}
                  onChange={(e) => setNewRoomTitle(e.target.value)}
                  required
                  className="w-full p-2 rounded bg-gray-700 border border-gray-600"
                />
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="privateCheck"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                  />
                  <label htmlFor="privateCheck">Private Room</label>
                </div>
                {isPrivate && (
                   <input 
                    type="password" 
                    placeholder="Room Password" 
                    value={newRoomPassword}
                    onChange={(e) => setNewRoomPassword(e.target.value)}
                    className="w-full p-2 rounded bg-gray-700 border border-gray-600"
                  />
                )}
                <div>
                   <label className="text-sm text-gray-400">Max Players: {maxPlayers}</label>
                   <input 
                    type="range" 
                    min="4" 
                    max="8" 
                    value={maxPlayers} 
                    onChange={(e) => setMaxPlayers(e.target.value)}
                    className="w-full mt-1"
                   />
                </div>
                <div className="flex gap-2 mt-4">
                  <button type="submit" className="flex-1 bg-green-600 py-2 rounded font-bold">Create</button>
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)} 
                    className="flex-1 bg-gray-600 py-2 rounded font-bold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Private Join Modal */}
        {joinModalOpen && (
           <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
           <div className="bg-gray-800 p-8 rounded-lg w-80 border border-gray-600">
             <h2 className="text-xl font-bold mb-4">🔒 Private Room</h2>
             <input 
               type="password" 
               placeholder="Enter Password" 
               value={joinPassword}
               onChange={(e) => setJoinPassword(e.target.value)}
               className="w-full p-2 mb-4 rounded bg-gray-700 border border-gray-600"
             />
              <div className="flex gap-2">
                  <button onClick={handlePrivateJoinSubmit} className="flex-1 bg-blue-600 py-2 rounded font-bold">Join</button>
                  <button 
                    onClick={() => { setJoinModalOpen(false); setJoinPassword(''); }} 
                    className="flex-1 bg-gray-600 py-2 rounded font-bold"
                  >
                    Cancel
                  </button>
                </div>
           </div>
         </div>
        )}

      </div>
    </div>
  );
}
