export const state = {
  projects: [],
  query: '',
  filter: 'all',
  sort: 'default',
  theme: null,
  phase: 'loading',
  storageWarning: '',
};

const statuses = new Set(['new', 'in_progress', 'done']);
const byTitle = new Intl.Collator('ru', {sensitivity: 'base', numeric: true});

function progressFor(status, progress) {
  if (status === 'new') return 0;
  if (status === 'done') return 100;
  return progress >= 1 && progress <= 99 ? progress : 50;
}

export function validProjectList(projects) {
  if (!Array.isArray(projects)) return false;
  const ids = new Set();
  return projects.every(project => {
    if (!project || typeof project !== 'object') return false;
    const {id, title, description, status, progress} = project;
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) return false;
    ids.add(id);
    return typeof title === 'string' && Boolean(title.trim()) &&
      typeof description === 'string' && Boolean(description.trim()) &&
      statuses.has(status) && Number.isInteger(progress) &&
      progressFor(status, progress) === progress;
  });
}

export function getVisibleProjects() {
  const query = state.query.trim().toLocaleLowerCase('ru');
  const visible = state.projects.filter(project => {
    if (state.filter !== 'all' && project.status !== state.filter) return false;
    return project.title.toLocaleLowerCase('ru').includes(query) ||
      project.description.toLocaleLowerCase('ru').includes(query);
  });
  if (state.sort === 'title') {
    visible.sort((first, second) => byTitle.compare(first.title, second.title));
  } else if (state.sort === 'progress') {
    visible.sort((first, second) => second.progress - first.progress);
  }
  return visible;
}

export function getStats() {
  return {
    total: state.projects.length,
    working: state.projects.filter(project => project.status === 'in_progress').length,
    done: state.projects.filter(project => project.status === 'done').length,
  };
}

export function addProject(title, description) {
  state.projects.push({
    id: crypto.randomUUID(),
    title,
    description,
    status: 'new',
    progress: 0,
  });
}

export function changeStatus(id, status) {
  const project = state.projects.find(item => item.id === id);
  if (!project || !statuses.has(status)) return;
  project.status = status;
  project.progress = progressFor(status, project.progress);
}

export function removeProject(id) {
  state.projects = state.projects.filter(project => project.id !== id);
}
