import './menu.js';
import { describeTrail, sortTrails, timeAgo } from './status.js';

const DATA_URL = 'https://raw.githubusercontent.com/theckeler/neo-ohio-trail-status/data/status.json';
const SAVED = 'trail-status';

const BADGES = {
  open: { label: 'Go ride', icon: 'm4 10 4 4 8-8' },
  closed: { label: 'Closed', icon: 'm5 5 10 10M15 5 5 15' },
  unknown: { label: 'Check first', icon: 'M7.5 7.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M10 15h.01' },
};

const refreshButton = document.getElementById('refresh');
const message = document.getElementById('message');
const list = document.getElementById('trails');
let data = null;
let offline = false;
let loading = false;

// Scraped text only ever goes in as text, never as HTML.
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function badge(access, stale) {
  const known = Object.hasOwn(BADGES, access) ? access : 'unknown';
  const node = element('span', 'status-badge');
  node.dataset.access = known;
  if (stale) node.dataset.stale = '';
  node.innerHTML = `<svg aria-hidden="true" viewBox="0 0 20 20" class="size-5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${BADGES[known].icon}"/></svg>`;
  node.append(BADGES[known].label);
  return node;
}

function trailCard(trail, source, now) {
  const { stale, lines } = describeTrail(trail, source, now);
  const card = element('li', 'flex flex-col gap-2 rounded-lg border border-gray-300 bg-white p-4');
  // The badge gets its own line, so it sits in the same place on every card.
  const status = element('div');
  status.append(badge(trail.access, stale));
  card.append(element('h3', 'font-semibold', trail.name), status);
  if (trail.notes) card.append(element('p', 'break-words', trail.notes));
  card.append(element('p', 'text-sm text-gray-700', lines.join(' ')));
  return card;
}

function render() {
  const now = Date.now();
  list.replaceChildren(
    ...Object.entries(data.sources).map(([key, source]) => {
      const section = element('section');
      section.append(element('h2', 'text-xl font-bold', source.label));
      if (/^https?:\/\//.test(source.url)) {
        const link = element('a', 'text-link', "View the park's status page");
        link.href = source.url;
        section.append(link);
      }
      const trails = sortTrails(data.trails.filter((trail) => trail.system === key));
      const items = element('ul', 'mt-1 flex flex-col gap-3');
      items.append(...trails.map((trail) => trailCard(trail, source, now)));
      section.append(trails.length ? items : element('p', '', 'No trail status available yet.'));
      return section;
    }),
  );

  const checked = `Checked ${timeAgo(data.generatedAt, now)}.`;
  message.textContent = offline ? `Could not refresh. Showing saved status. ${checked}` : checked;
}

function isStatus(value) {
  return Array.isArray(value?.trails) && typeof value.sources === 'object' && value.sources !== null;
}

// Storage can be blocked, for example in private windows.
function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED));
    return isStatus(saved) ? saved : null;
  } catch {
    return null;
  }
}

async function load() {
  if (loading) return;
  loading = true;
  refreshButton.disabled = true;
  refreshButton.firstElementChild.classList.add('animate-spin');
  message.textContent = 'Refreshing…';
  // Long enough to see that a quick refresh did something.
  const minimumSpin = new Promise((resolve) => setTimeout(resolve, 500));
  try {
    const response = await fetch(DATA_URL, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const fresh = await response.json();
    if (!isStatus(fresh)) throw new Error('Unexpected data');
    data = fresh;
    offline = false;
    try {
      localStorage.setItem(SAVED, JSON.stringify(fresh));
    } catch {
      // Saving is only for offline use.
    }
  } catch (error) {
    console.warn(error);
    data ??= readSaved();
    offline = true;
  }
  await minimumSpin;
  if (data) render();
  else message.textContent = 'Could not load trail status. Check your connection and try again.';
  refreshButton.firstElementChild.classList.remove('animate-spin');
  refreshButton.disabled = false;
  loading = false;
}

refreshButton.addEventListener('click', load);
// An installed app can stay open for days. Reload when it comes back into view.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') load();
});
load();
