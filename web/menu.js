// Header menu, install button and offline support, shared by every page.
import './install.js';

const button = document.getElementById('menu-button');
const menu = document.getElementById('menu');

function setOpen(open) {
  menu.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
}

button.addEventListener('click', () => setOpen(menu.hidden));
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || menu.hidden) return;
  setOpen(false);
  button.focus();
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('#menu, #menu-button')) setOpen(false);
});

navigator.serviceWorker?.register('sw.js').catch(() => {}); // the site still works without it
