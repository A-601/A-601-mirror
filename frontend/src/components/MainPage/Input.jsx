import { memo, useCallback, useState } from "react";

const SearchInput = memo(({ onSearch }) => {
  const [value, setValue] = useState("");

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const trimmed = value.trim();
      if (onSearch) onSearch(trimmed);
    },
    [value, onSearch],
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter") {
        handleSubmit(e);
      }
    },
    [handleSubmit],
  );

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: 'flex',
        border: '1px solid var(--color-red)',
        background: 'transparent',
      }}
    >
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="방 이름 "
        className="placeholder:text-white placeholder:opacity-70"
        style={{
          background: 'transparent',
          border: 'none',
          outline: 'none',
          color: 'white',
          padding: '6px 12px',
          fontFamily: 'Noto Sans KR, sans-serif',
          fontSize: '0.85rem',
          width: '180px',
        }}
      />
      <button
        type="submit"
        style={{
          background: 'var(--color-red)',
          border: 'none',
          cursor: 'pointer',
          padding: '0 12px',
          color: '#fff',
          fontSize: '0.85rem',
        }}
      >
        검색
      </button>
    </form>
  );
});

SearchInput.displayName = "SearchInput";
export default SearchInput;
