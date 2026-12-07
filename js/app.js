import {state, addProject, changeStatus, removeProject, validProjectList} from './state.js';
import {readStorage, writeStorage} from './storage.js';
import {render, renderStorageWarning, renderTheme, systemTheme} from './render.js';

const $ = selector => document.querySelector(selector);
const query = $('#query');
const filter = $('#filter');
const sort = $('#sort');
const add = $('#add');
const reset = $('#reset');
const list = $('#projects');
const dialog = $('#dialog');
const form = $('#form');
const fields = [form.elements.title, form.elements.description];

function persist() {
  state.storageWarning = writeStorage(state.projects, state.theme)
    ? ''
    : 'Изменения действуют в этой вкладке. Сохранить их не удалось.';
  renderStorageWarning();
}

async function loadProjects() {
  state.phase = 'loading';
  render();
  const saved = readStorage();
  state.storageWarning = saved.warning;
  try {
    if (saved.data) {
      state.projects = saved.data.projects;
      state.theme ??= saved.data.theme;
    } else {
      const response = await fetch('./data/projects.json', {cache: 'no-store'});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const projects = await response.json();
      if (!validProjectList(projects)) throw new Error('Invalid project list');
      state.projects = projects;
      if (state.theme !== null) persist();
    }
    state.phase = 'success';
  } catch {
    state.phase = 'error';
  }
  render();
}

function resetFilters() {
  state.query = '';
  state.filter = 'all';
}

function showFieldError(field, message) {
  $('#' + field.name + '-error').textContent = message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

function clearForm() {
  form.reset();
  for (const field of fields) showFieldError(field, '');
}

function submitProject(event) {
  event.preventDefault();
  let firstInvalidField;
  for (const field of fields) {
    const length = field.value.trim().length;
    const invalid = length < field.minLength || length > field.maxLength;
    showFieldError(field, invalid
      ? 'Допустимая длина: от ' + field.minLength + ' до ' + field.maxLength + ' символов.'
      : '');
    if (invalid) firstInvalidField ??= field;
  }
  if (firstInvalidField) {
    firstInvalidField.focus();
    return;
  }

  addProject(fields[0].value.trim(), fields[1].value.trim());
  resetFilters();
  clearForm();
  dialog.close();
  persist();
  render();
}

function focusCard(id, position, action) {
  const cards = Array.from(list.children);
  const card = cards.find(item => item.dataset.id === id)
    ?? cards[Math.min(position, cards.length - 1)];
  const target = card?.querySelector('[data-action="' + action + '"]')
    ?? (reset.hidden ? add : reset);
  target.focus();
}

function bindEvents() {
  query.addEventListener('input', () => {
    state.query = query.value;
    render();
  });
  filter.addEventListener('change', () => {
    state.filter = filter.value;
    render();
  });
  sort.addEventListener('change', () => {
    state.sort = sort.value;
    render();
  });
  reset.addEventListener('click', () => {
    resetFilters();
    render();
    query.focus();
  });
  $('#retry').addEventListener('click', async () => {
    await loadProjects();
    if (document.activeElement === document.body) {
      (state.phase === 'error' ? $('#retry') : add).focus();
    }
  });

  add.addEventListener('click', () => {
    clearForm();
    dialog.showModal();
  });
  $('#cancel').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!dialog.open) add.focus();
  });
  form.addEventListener('submit', submitProject);

  list.addEventListener('change', event => {
    const select = event.target.closest('select[data-action="status"]');
    if (!select || !list.contains(select)) return;
    const card = select.closest('.project');
    const position = Array.from(list.children).indexOf(card);
    changeStatus(card.dataset.id, select.value);
    persist();
    render();
    focusCard(card.dataset.id, position, 'status');
  });

  list.addEventListener('click', event => {
    const button = event.target.closest('button[data-action="delete"]');
    if (!button || !list.contains(button)) return;
    const card = button.closest('.project');
    if (!window.confirm('Удалить проект «' + card.querySelector('h2').textContent + '»?')) return;
    const position = Array.from(list.children).indexOf(card);
    removeProject(card.dataset.id);
    persist();
    render();
    if (list.childElementCount) focusCard(null, position, 'delete');
    else add.focus();
  });

  $('#theme').addEventListener('click', () => {
    state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    if (state.phase === 'success') persist();
    renderTheme();
  });
  systemTheme.addEventListener('change', renderTheme);
}

bindEvents();
loadProjects();
