// SearchInput 컴포넌트
import React, { useState } from 'react';
import { Search } from 'lucide-react';

const SearchInput = () => {
  const [value, setValue] = useState('');

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #1a0a0a 0%, #2a1515 100%)',
        border: '1px solid #FF0000',
        borderRadius: 8,
        overflow: 'hidden',
        width: 400,
      }}
    >
      {/* Input */}
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="방 이름을 입력하세요"
        style={{
          flex: 1,
          padding: '12px 16px',
          background: 'transparent',
          border: 'none',
          color: '#fff',
          fontSize: 14,
          outline: 'none',
        }}
      />

      {/* Search Button */}
      <button
        style={{
          padding: '12px 16px',
          background: '#8B0000',
          border: 'none',
          borderLeft: '1px solid #FF0000',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Search size={20} color="#fff" />
      </button>
    </div>
  );
};

export default SearchInput;