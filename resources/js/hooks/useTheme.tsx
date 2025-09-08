// resources/js/hooks/useTheme.ts
import { useState, useEffect } from 'react';

export type Theme = 'light' | 'dark' | 'auto';

export const useTheme = () => {
  // Get initial theme from localStorage or system preference
  const getInitialTheme = (): Theme => {
    const stored = localStorage.getItem('theme') as Theme | null;
    if (stored === 'light' || stored === 'dark' || stored === 'auto') {
      return stored;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };

  const [theme, setTheme] = useState<Theme>(getInitialTheme());

  useEffect(() => {
    const updateTheme = () => {
      if (theme === 'auto') {
        const preferred = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        document.documentElement.setAttribute('data-bs-theme', preferred);
      } else {
        document.documentElement.setAttribute('data-bs-theme', theme);
      }
    };
    updateTheme();
  }, [theme]);

  return { theme, setTheme };
};
