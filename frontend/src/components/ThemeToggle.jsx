import { useTheme } from '../context/ThemeContext';
import { MoonIcon, SunIcon } from './Icons';
import './ThemeToggle.css';

export default function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      className={`theme-toggle ${className}`}
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <span className={`theme-toggle-icon ${!isDark ? 'is-active' : 'is-hidden'}`}>
        <SunIcon size={18} />
      </span>
      <span className={`theme-toggle-icon ${isDark ? 'is-active' : 'is-hidden'}`}>
        <MoonIcon size={18} />
      </span>
    </button>
  );
}
