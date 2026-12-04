import { initTeapot } from './teapot.js';
import { initProjectGallery } from './gallery.js';

const themeButton = document.querySelector('.theme-toggle');
const moon = '<path d="M20.3 14a8.5 8.5 0 0 1-10.2-10.3A8.5 8.5 0 1 0 20.3 14Z"/>';
const sun = '<circle cx="12" cy="12" r="3.7"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>';
function syncThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeButton.setAttribute('aria-label', 'Switch to ' + (dark ? 'light' : 'dark') + ' theme');
  themeButton.querySelector('svg').innerHTML = dark ? sun : moon;
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
}
syncThemeButton();
themeButton.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('marqicci-theme', theme); } catch { /* Persistence is optional. */ }
  syncThemeButton();
  window.dispatchEvent(new CustomEvent('themechange'));
});

const filterGroup = document.querySelector('.project-filters');
const cards = [...document.querySelectorAll('.project-card')];
filterGroup.hidden = false;
filterGroup.addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filterGroup.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  let visible = 0;
  for (const card of cards) {
    const tags = (card.dataset.tags || '').toLowerCase().split(/\s+/);
    const show = button.dataset.filter === 'all' || tags.includes(button.dataset.filter);
    card.hidden = !show;
    if (show) visible++;
  }
  document.querySelector('#filter-status').textContent = visible + (visible === 1 ? ' project shown.' : ' projects shown.');
});

initTeapot(document.querySelector('#tea-logo'));
initProjectGallery();

const navLinks = [...document.querySelectorAll('.main-nav a')];
const navSections = navLinks.map(link => document.querySelector(link.hash));
const header = document.querySelector('.site-header');
let pendingFrame = false;
function syncNavigation() {
  const readingLine = header.offsetHeight + 48;
  const current = navSections.find(section => {
    const bounds = section.getBoundingClientRect();
    return bounds.top <= readingLine && bounds.bottom > readingLine;
  });
  for (const link of navLinks) {
    if (current && link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  pendingFrame = false;
}
function scheduleNavigationUpdate() {
  if (pendingFrame) return;
  pendingFrame = true;
  requestAnimationFrame(syncNavigation);
}
syncNavigation();
window.addEventListener('scroll', scheduleNavigationUpdate, { passive: true });
window.addEventListener('resize', scheduleNavigationUpdate);
