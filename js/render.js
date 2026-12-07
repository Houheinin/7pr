import {state, getVisibleProjects, getStats} from './state.js';

const $ = selector => document.querySelector(selector);
const list = $('#projects');
const template = $('#project-template');
export const systemTheme = matchMedia('(prefers-color-scheme: dark)');

function makeCard(project) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.dataset.id = project.id;
  card.querySelector('h2').textContent = project.title;
  card.querySelector('.description').textContent = project.description;
  const status = card.querySelector('select');
  status.value = project.status;
  status.setAttribute('aria-label', 'Статус проекта «' + project.title + '»');
  card.querySelector('progress').value = project.progress;
  card.querySelector('.percent').textContent = project.progress + '%';
  card.querySelector('[data-action="delete"]')
    .setAttribute('aria-label', 'Удалить проект «' + project.title + '»');
  return card;
}

export function renderTheme() {
  const theme = state.theme ?? (systemTheme.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  $('#theme').setAttribute('aria-pressed', String(theme === 'dark'));
}

export function renderStorageWarning() {
  const warning = $('#storage-warning');
  if (warning.textContent !== state.storageWarning) {
    warning.textContent = state.storageWarning;
  }
}

export function render() {
  const ready = state.phase === 'success';
  const visible = ready ? getVisibleProjects() : [];
  const empty = ready && visible.length === 0;
  const hasFilters = state.filter !== 'all' || Boolean(state.query.trim());
  const stats = getStats();

  for (const [id, value] of Object.entries(stats)) {
    $('#' + id).textContent = ready ? String(value) : '—';
  }
  $('#query').value = state.query;
  $('#filter').value = state.filter;
  $('#sort').value = state.sort;
  for (const id of ['query', 'filter', 'sort', 'add']) {
    $('#' + id).disabled = !ready;
  }

  let message = '';
  if (state.phase === 'loading') {
    message = 'Загрузка проектов…';
  } else if (empty) {
    message = hasFilters
      ? 'По заданным условиям ничего не найдено.'
      : 'Проектов пока нет. Создайте новый проект.';
  }
  if ($('#message').textContent !== message) $('#message').textContent = message;
  $('#load-error').textContent = state.phase === 'error'
    ? 'Не удалось загрузить проекты. Повторите попытку.'
    : '';
  $('#retry').hidden = state.phase !== 'error';
  $('#reset').hidden = !(empty && hasFilters);
  list.setAttribute('aria-busy', String(state.phase === 'loading'));
  list.replaceChildren(...visible.map(makeCard));
  renderTheme();
  renderStorageWarning();
}
