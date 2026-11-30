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
const areaNav = document.getElementById('areas');
const areaList = areaNav.querySelector('ul');
const header = document.querySelector('header');
const moreAreas = document.getElementById('more-areas');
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
  node.innerHTML = `<svg aria-hidden="true" viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${BADGES[known].icon}"/></svg>`;
  node.append(BADGES[known].label);
  return node;
}

function trailCard(trail, source, now) {
  const { stale, lines } = describeTrail(trail, source, now);
  const card = element('li', 'flex flex-col gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2');
  const top = element('div', 'flex items-start justify-between gap-2');
  top.append(element('h3', 'min-w-0 text-base leading-snug font-semibold', trail.name), badge(trail.access, stale));
  card.append(top);
  if (trail.notes) card.append(element('p', 'text-sm leading-snug break-words', trail.notes));
  card.append(element('p', 'text-right text-xs text-gray-600', lines.join(' ')));
  return card;
}

const EXTERNAL_ICON = `<svg aria-hidden="true" viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>`;

// Icon only, so the label says where it goes.
function parkLink(source) {
  const link = element('a', 'icon-link');
  link.href = source.url;
  link.setAttribute('aria-label', `View the ${source.label} status page`);
  link.title = link.getAttribute('aria-label');
  link.innerHTML = EXTERNAL_ICON;
  return link;
}

function areaSection(key, source, now) {
  const section = element('section', 'area');
  section.id = key;
  const heading = element('div', 'flex items-center gap-1');
  heading.append(element('h2', 'text-lg leading-tight font-bold', source.label));
  if (/^https?:\/\//.test(source.url)) heading.append(parkLink(source));
  const trails = sortTrails(data.trails.filter((trail) => trail.system === key));
  const items = element('ul', 'flex flex-col gap-2');
  items.append(...trails.map((trail) => trailCard(trail, source, now)));
  section.append(heading, trails.length ? items : element('p', 'text-sm', 'No trail status available yet.'));
  return section;
}

// One link per area in the data, so a new source appears here on its own.
function renderAreaNav() {
  const links = Object.entries(data.sources).map(([key, source]) => {
    const item = element('li');
    const link = element('a', 'area-link', source.label);
    link.href = `#${key}`;
    item.append(link);
    return item;
  });
  areaList.replaceChildren(...links);
  areaNav.hidden = links.length === 0;
  updateScrollHint();
}

// Shows the fade and arrow only while there are more areas off to the right.
// The 1px allows for fractional scroll positions on phones.
function updateScrollHint() {
  moreAreas.hidden = areaList.scrollLeft + areaList.clientWidth >= areaList.scrollWidth - 1;
}

function render() {
  const now = Date.now();
  const firstRender = list.childElementCount === 0;
  renderAreaNav();
  list.replaceChildren(...Object.entries(data.sources).map(([key, source]) => areaSection(key, source, now)));

  const checked = `Checked ${timeAgo(data.generatedAt, now)}.`;
  message.textContent = offline ? `Could not refresh. Showing saved status. ${checked}` : checked;

  // A link to an area arrives before the trails do, so jump once they exist.
  // The observer has not seen the new area links yet, so measure first.
  if (firstRender && location.hash) {
    setHeaderHeight();
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
}

function setHeaderHeight() {
  document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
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

// Jumps must stop below the sticky header, whose height changes with the area
// links, the open menu and the phone's notch.
new ResizeObserver(setHeaderHeight).observe(header);
new ResizeObserver(updateScrollHint).observe(areaList);
areaList.addEventListener('scroll', updateScrollHint, { passive: true });

refreshButton.addEventListener('click', load);
// An installed app can stay open for days. Reload when it comes back into view.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') load();
});
load();
