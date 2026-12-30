'use strict';
const screenshot = document.getElementById('workspace');
const gitDemo = document.getElementById('git-demo');
const themes = document.querySelectorAll('[data-theme]');
const languageSelect = document.getElementById('language');
languageSelect.addEventListener('change', () => {
  const supported = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko'];
  if (!supported.includes(languageSelect.value)) return;
  const url = new URL(location.href);
  url.pathname = `/${languageSelect.value}/`;
  url.searchParams.delete('lang');
  location.assign(url.href);
});

// Workspace and Properties follow Latest. Other examples use versioned captures.
const tour = document.querySelector('.tour');
const zoom = document.querySelector('.zoom');
const viewer = document.getElementById('viewer');
const platform = navigator.userAgentData?.platform || navigator.platform;
const desktop = /^Win/i.test(platform) ? 'windows' :
  /^Mac/i.test(platform) && navigator.maxTouchPoints < 2 ? 'mac' :
  /^Linux/i.test(platform) && !/Android|CrOS/.test(navigator.userAgent) ? 'linux' : null;
if (desktop) {
  document.getElementById(desktop + '-download').classList.add('current-os');
  const download = document.querySelector('[data-platform-download]');
  if (download) {
    download.href = '#' + desktop + '-download';
    download.querySelector('[data-download-label]').textContent = download.dataset[desktop];
  }
}

const scale = viewer.querySelector('.scale');
const viewport = viewer.querySelector('.viewport');
const preview = viewer.querySelector('img');
const locale = document.documentElement.lang;
const switcher = document.querySelector('.theme-switch');
const originalAlt = screenshot.alt;
const heading = document.querySelector('.product-bar > span:nth-child(2)');
const originalHeading = heading.textContent;
let currentView = 'workspace';
let theme = 'light';

function showView() {
  const button = tour.querySelector('[data-view="' + currentView + '"]');
  const workspace = currentView === 'workspace';
  const properties = currentView === 'properties';
  const hasThemes = workspace || currentView === 'update';
  const filename = locale + '-' + currentView + (hasThemes ? '-' + theme : '') + '.png';
  const version = screenshot.dataset.release;
  const legacy = '/assets/tour-1.12.0/' + filename;
  const src = '/assets/screenshots/' + filename + (version ? '?v=' + version : '');
  screenshot.onerror = workspace || properties ? null : () => {
    screenshot.onerror = null;
    zoom.href = screenshot.src = legacy;
  };
  zoom.href = screenshot.src = src;
  screenshot.alt = workspace ? originalAlt : 'StoneSVN · ' + button.textContent;
  heading.textContent = workspace ? originalHeading : button.textContent;
  switcher.hidden = !hasThemes;
  if (gitDemo) gitDemo.srcset = workspace ? gitDemo.dataset.base + '-' + theme + '.png?v=' + version : '';
  for (const item of tour.children) item.setAttribute('aria-pressed', String(item === button));
  themes.forEach(item => item.setAttribute('aria-pressed', String(item.dataset.theme === theme)));
}
const incomingTab = tour.querySelector('[data-view="update-incoming"]');
if (incomingTab) {
  const incoming = new Image();
  incoming.onload = () => { incomingTab.hidden = false; };
  incoming.src = '/assets/screenshots/' + locale + '-update-incoming.png?v=' + screenshot.dataset.release;
}
tour.hidden = false;
tour.addEventListener('click', event => {
  if (!event.target.dataset.view) return;
  currentView = event.target.dataset.view;
  showView();
});
themes.forEach(button => button.addEventListener('click', () => {
  theme = button.dataset.theme;
  showView();
}));
zoom.addEventListener('click', event => {
  if (!viewer.showModal || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  preview.src = screenshot.currentSrc || screenshot.src;
  preview.alt = screenshot.alt;
  setExpanded(false);
  viewer.showModal();
  viewport.scrollTo(0, 0);
});
function setExpanded(expanded) {
  viewer.classList.toggle('expanded', expanded);
  scale.setAttribute('aria-pressed', String(expanded));
}
function toggleSize() {
  setExpanded(!viewer.classList.contains('expanded'));
  viewport.focus({preventScroll: true});
}
scale.addEventListener('click', toggleSize);
preview.addEventListener('click', toggleSize);
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});

// A finite, local demonstration. Pause when it leaves the viewport.
const transfer = document.querySelector('.transfer');
const rows = [...transfer.querySelectorAll('li')];
const counters = [...transfer.querySelectorAll('.totals b')];
const toggle = transfer.querySelector('button');
const end = transfer.querySelector('.transfer-end');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let cursor = reduced.matches ? rows.length : 0;
let paused = false;
let visible = false;
let timer;
function renderDemo() {
  const counts = counters.map(() => 0);
  rows.forEach((row, index) => {
    row.hidden = index >= cursor || index < cursor - 5;
    row.classList.toggle('current', index === cursor - 1);
    if (index < cursor) counts[Number(row.dataset.kind)]++;
  });
  counters.forEach((counter, index) => { counter.textContent = counts[index]; });
  transfer.querySelector('time').textContent = '00:' + String(Math.floor(cursor * 0.8)).padStart(2, '0');
  const done = cursor === rows.length;
  end.style.visibility = done ? 'visible' : 'hidden';
  [...toggle.children].forEach((label, index) => { label.hidden = index !== (done ? 2 : paused ? 1 : 0); });
  clearTimeout(timer);
  if (!done && !paused && visible && !document.hidden) {
    timer = setTimeout(() => { cursor++; renderDemo(); }, 800);
  }
}
transfer.classList.add('playable');
toggle.hidden = false;
toggle.addEventListener('click', () => {
  if (cursor === rows.length) { cursor = 0; paused = false; }
  else paused = !paused;
  renderDemo();
});
document.addEventListener('visibilitychange', renderDemo);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible && !cursor) cursor = 1;
  renderDemo();
}).observe(transfer);
