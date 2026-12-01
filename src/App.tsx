import { useLayoutEffect, useState } from 'react';
import Home from './pages/Home';
import { AuthProvider } from './lib/auth';

const themeKey = 'text2query.theme';

function initialTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch { /* Storage can be unavailable in private browsing. */ }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [theme, setTheme] = useState(initialTheme);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#141b20' : '#f6f8fa');
  }, [theme]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem(themeKey, next); } catch { /* Keep the in-memory choice. */ }
  }

  return (
    <AuthProvider>
      <div className="theme-controls">
        <button className="secondary" aria-pressed={theme === 'dark'} onClick={toggleTheme}>Dark mode</button>
      </div>
      <Home />
    </AuthProvider>
  );
}
