import { useEffect, useState } from 'react'

export function useSessionStorageValue(key, fallback = null, intervalMs = 200) {
  const read = () => {
    try {
      const v = sessionStorage.getItem(key)
      return v ?? fallback
    } catch {
      return fallback
    }
  }

  const [value, setValue] = useState(read)

  useEffect(() => {
    // 같은 탭에서는 storage 이벤트가 안 뜨므로 polling으로 반영
    const t = setInterval(() => {
      setValue((prev) => {
        const next = read()
        return prev === next ? prev : next
      })
    }, intervalMs)

    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, intervalMs])

  return value
}
