import './style.css';
import { createPlayer } from './player.js';

// Theme management
function initTheme() {
  const toggle = document.getElementById('theme-toggle');
  const icon = document.getElementById('theme-icon');

  const saved = localStorage.getItem('radio-theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');

  document.documentElement.setAttribute('data-theme', theme);
  icon.textContent = theme === 'dark' ? '☀' : '◑';

  toggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('radio-theme', next);
    icon.textContent = next === 'dark' ? '☀' : '◑';
  });
}

initTheme();
createPlayer();
