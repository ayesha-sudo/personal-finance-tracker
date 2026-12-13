import { useCallback, useEffect, useRef, useState } from 'react';

const memory = {};

export function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw != null) return JSON.parse(raw);
  } catch {
    if (key in memory) return memory[key];
  }
  return fallback;
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    memory[key] = value;
  }
}

/** useState that persists to localStorage (falls back to memory when storage is blocked). */
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => readStorage(key, initial));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    writeStorage(key, value);
  }, [key, value]);

  const set = useCallback((next) => setValue(next), []);
  return [value, set];
}
