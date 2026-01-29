import { SearchOutlined } from "@ant-design/icons";
import { ConfigProvider, Input } from "antd";
import { createStyles } from "antd-style";
import { memo, useCallback } from "react";

const { Search } = Input;

const useStyles = createStyles(() => ({
  searchWrapper: {
    width: 400,

    ".ant-input-affix-wrapper": {
      backgroundColor: "rgba(26, 10, 10, 0.8)",
      border: "1px solid #FF0000",
      borderRight: "none",
      borderRadius: "8px 0 0 8px",
      height: 44,

      "&:hover, &.ant-input-affix-wrapper-focused": {
        borderColor: "#ff4444",
        boxShadow: "0 0 8px rgba(255, 0, 0, 0.3)",
      },

      "input.ant-input": {
        backgroundColor: "transparent",
        color: "#fff",
        "&::placeholder": { color: "#9ca3af" },
      },
    },

    ".ant-input-group-addon": {
      ".ant-btn": {
        borderRadius: "0 8px 8px 0",
        height: 44,
        width: 50,
        border: "1px solid #FF0000",
      },
    },
  },
}));

// 검색 버튼 전용 테마 토큰
const searchTheme = {
  token: {
    colorPrimary: "#870D0F",
    colorPrimaryHover: "#a01012",
    colorPrimaryActive: "#6a0a0c",
  },
};

const SearchInput = memo(({ onSearch, loading = false }) => {
  const { styles } = useStyles();

  const handleSearch = useCallback(
    (value) => {
      const trimmed = value.trim();
      if (onSearch) onSearch(trimmed);
    },
    [onSearch],
  );

  return (
    <ConfigProvider theme={searchTheme}>
      <div className={styles.searchWrapper}>
        <Search
          placeholder="방 이름을 입력하세요"
          allowClear
          enterButton={<SearchOutlined />}
          size="large"
          loading={loading}
          onSearch={handleSearch}
        />
      </div>
    </ConfigProvider>
  );
});

SearchInput.displayName = "SearchInput";
export default SearchInput;
