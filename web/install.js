// The header install button. iOS has no way for a page to start installing, so
// there it shows the steps instead.
import { installMode } from './install-mode.js';

const button = document.getElementById('install');
const dialog = document.getElementById('install-steps');
const standalone = matchMedia('(display-mode: standalone)');
let promptEvent = null;
let justInstalled = false;

const mode = () =>
  installMode({
    installed: justInstalled || standalone.matches || navigator.standalone === true,
    hasPrompt: promptEvent !== null,
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
  });

function update() {
  button.hidden = mode() === null;
}

// Chrome and other Chromium browsers send this when the site can be installed.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault(); // use our button instead of the browser's banner
  promptEvent = event;
  update();
});
window.addEventListener('appinstalled', () => {
  justInstalled = true;
  update();
});
standalone.addEventListener('change', update);

button.addEventListener('click', async () => {
  if (mode() !== 'prompt') {
    dialog.showModal();
    return;
  }
  // Each prompt event can only be used once.
  const event = promptEvent;
  promptEvent = null;
  await event.prompt();
  update();
});

update();
