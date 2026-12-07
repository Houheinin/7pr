import {validProjectList} from './state.js';

const KEY = 'project-hub:v1';

export function readStorage() {
  let raw;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return {data: null, warning: 'Локальное хранилище недоступно.'};
  }
  if (raw === null) return {data: null, warning: ''};

  try {
    const data = JSON.parse(raw);
    if (!data || !validProjectList(data.projects) ||
        ![null, 'light', 'dark'].includes(data.theme)) {
      throw new Error('Invalid project state');
    }
    return {data, warning: ''};
  } catch {
    return {
      data: null,
      warning: 'Сохранённые данные повреждены. Будут загружены исходные проекты.',
    };
  }
}

export function writeStorage(projects, theme) {
  try {
    localStorage.setItem(KEY, JSON.stringify({projects, theme}));
    return true;
  } catch {
    return false;
  }
}
