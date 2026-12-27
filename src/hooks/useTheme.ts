import { useCallback, useEffect, useState } from 'react';

export type NexaTheme = 'obsidian' | 'ivory';

const STORAGE_KEY = 'nexa_theme_v1';

function readInitialTheme(): NexaTheme {
  if (typeof window === 'undefined') return 'obsidian';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ivory' || saved === 'obsidian') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'obsidian';
}

export function useTheme() {
  const [theme, setTheme] = useState<NexaTheme>(readInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'ivory') {
      root.classList.remove('dark');
      root.classList.add('theme-light');
    } else {
      root.classList.add('dark');
      root.classList.remove('theme-light');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'ivory' ? '#F6F4EE' : '#090C0B');
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'obsidian' ? 'ivory' : 'obsidian'));
  }, []);

  return { theme, setTheme, toggleTheme };
}
