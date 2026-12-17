import { useCallback, useEffect, useState } from 'react';
export function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('gym_theme') || 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('gym_theme', theme);
  }, [theme]);
  const toggle = useCallback(() => setTheme(t => (t === 'dark' ? 'light' : 'dark')), []);
  return { theme, toggle };
}
