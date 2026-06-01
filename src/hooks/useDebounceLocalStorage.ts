import { useEffect, useRef } from "react";

export function useDebounceLocalStorage(key: string, value: any, delay = 300) {
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (!key) return;
    // Skip initial write to avoid overwriting existing localStorage values on mount
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      if (value === null || value === undefined) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(
          key,
          typeof value === "string" ? value : JSON.stringify(value)
        );
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [key, value, delay]);
}
