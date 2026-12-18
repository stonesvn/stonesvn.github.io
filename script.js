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

// The workspace and properties images follow the current release. The other
// examples show the version in which the progress panel was introduced.
const tour = document.querySelector('.tour');
const zoom = document.querySelector('.zoom');
const viewer = document.getElementById('viewer');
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
  const src = workspace || properties
    ? '/assets/screenshots/' + filename + (version ? '?v=' + version : '')
    : '/assets/tour-1.10.0/' + filename;
  zoom.href = screenshot.src = src;
  screenshot.alt = workspace ? originalAlt : 'StoneSVN · ' + button.textContent;
  heading.textContent = workspace ? originalHeading : button.textContent;
  switcher.hidden = !hasThemes;
  if (gitDemo) gitDemo.srcset = workspace ? gitDemo.dataset.base + '-' + theme + '.png?v=' + version : '';
  for (const item of tour.children) item.setAttribute('aria-pressed', String(item === button));
  themes.forEach(item => item.setAttribute('aria-pressed', String(item.dataset.theme === theme)));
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
  viewer.classList.remove('expanded');
  viewer.showModal();
  viewer.scrollTo(0, 0);
});
preview.addEventListener('click', () => viewer.classList.toggle('expanded'));
viewer.addEventListener('click', event => {
  if (event.target !== preview) viewer.close();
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
