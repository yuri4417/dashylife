const dateOfDemo = '2026-11-30';
const taskInFocus = 1;
const pages = [
  { id: 'inicio', label: 'Visão geral', glyph: 'layout-dashboard' },
  { id: 'tarefas', label: 'Tarefas', glyph: 'list-todo' },
  { id: 'rotina', label: 'Rotina', glyph: 'calendar-days' },
  { id: 'jogos', label: 'GameList', glyph: 'gamepad-2' },
  { id: 'configuracoes', label: 'Configurações', glyph: 'settings' },
];
const categories = {
  focus: { label: 'Pessoal' },
  wellness: { label: 'Bem-estar' },
  leisure: { label: 'Lazer' },
};
const gameStatuses = {
  playing: 'Jogando',
  queued: 'Na fila',
  finished: 'Concluído',
};
const tasks = [
  { id: 1, title: 'Revisar o plano da semana', date: dateOfDemo, done: false },
  { id: 2, title: 'Responder às mensagens pendentes', date: dateOfDemo, done: false },
  { id: 3, title: 'Separar as leituras de dezembro', date: dateOfDemo, done: false },
  { id: 4, title: 'Organizar a mesa de trabalho', date: dateOfDemo, done: true },
  { id: 5, title: 'Revisar gastos do mês', date: '2026-12-01', done: false },
  { id: 6, title: 'Escolher um jogo para o fim de semana', date: '2026-12-03', done: false },
];
const activities = [
  { id: 7, title: 'Planejamento da manhã', date: dateOfDemo, time: '08:30', category: 'focus' },
  { id: 8, title: 'Caminhada', date: dateOfDemo, time: '12:30', category: 'wellness' },
  { id: 9, title: 'Noite de jogo', date: dateOfDemo, time: '19:00', category: 'leisure' },
  { id: 10, title: 'Leitura', date: '2026-12-01', time: '18:00', category: 'focus' },
  { id: 11, title: 'Treino', date: '2026-12-02', time: '07:30', category: 'wellness' },
  { id: 12, title: 'Jogos com amigos', date: '2026-12-04', time: '20:00', category: 'leisure' },
];
const games = [
  { id: 13, title: 'Trilha do Vento', platform: 'PC', status: 'playing', cover: 'forest' },
  { id: 14, title: 'Sinal Boreal', platform: 'PlayStation', status: 'queued', cover: 'mountains' },
  { id: 15, title: 'Estufa do Sol', platform: 'Nintendo Switch', status: 'finished', cover: 'greenhouse' },
];
const state = {
  route: 'inicio',
  date: dateOfDemo,
  theme: 'light',
  taskFilter: 'all',
  taskQuery: '',
  gameFilter: 'all',
  gameQuery: '',
};
const main = document.querySelector('main');
const navigation = document.querySelector('.navigation');
const editor = document.querySelector('#editor');
const editorForm = document.querySelector('#editor-form');
const toast = document.querySelector('.toast');
const dateShort = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dateLong = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
let nextId = 16;
let editorContext;
let messageTimer;

const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function safe(value) {
  return String(value).replace(/[&<>"']/g, (char) => escapes[char]);
}

function dateAt(date) {
  return new Date(date + 'T12:00:00Z');
}

function addDays(date, offset) {
  const day = dateAt(date);
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}

function dateText(date, formatter = dateShort) {
  const label = formatter.format(dateAt(date));
  return label[0].toUpperCase() + label.slice(1);
}

function weekOf(date) {
  const start = addDays(date, -dateAt(date).getUTCDay());
  return weekdays.map((_, index) => addDays(start, index));
}

function normalize(term) {
  return term.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').trim();
}

function inDay(date) {
  return activities.filter((entry) => entry.date === date).sort((first, second) => first.time.localeCompare(second.time));
}

function announce(message) {
  clearTimeout(messageTimer);
  toast.textContent = message;
  messageTimer = setTimeout(() => { toast.textContent = ''; }, 3000);
}

function actionButton(label, glyph, attrs, style = 'primary') {
  return `<button class="button ${style}" type="button" ${attrs}>${icon(glyph, 18)}${safe(label)}</button>`;
}

function pageHeading(title, description, action = '') {
  return `<header class="page-heading">
    <div><h1>${title}</h1><p>${description}</p></div>${action}
  </header>`;
}

function sectionLink(route, label) {
  return `<a class="section-link" href="#${route}">${label}${icon('arrow-up-right', 15)}</a>`;
}

function navigationLink(page, route) {
  const current = route === page.id;
  return `<a href="#${page.id}" ${current ? 'aria-current="page"' : ''}>${icon(page.glyph)}<span>${page.label}</span></a>`;
}

function taskRow(task, showEdit = false) {
  const edit = showEdit
    ? `<button class="icon-button" data-action="edit-task" data-id="${task.id}" aria-label="Editar ${safe(task.title)}">${icon('pencil', 18)}</button>` : '';
  return `<li class="task-row ${task.done ? 'is-done' : ''}">
    <label class="task-label"><input type="checkbox" data-task="${task.id}" ${task.done ? 'checked' : ''}>
      <span><strong>${safe(task.title)}</strong>${showEdit ? `<small>${task.date ? dateText(task.date) : 'Sem prazo'}</small>` : ''}</span>
    </label>${edit}
  </li>`;
}

function dayButtons(week) {
  return `<div class="day-strip" role="group" aria-label="Dias da semana">${week.map((date, index) => {
    const selected = date === state.date;
    const weekday = weekdays[index];
    const count = inDay(date).length;
    return `<button class="day-button" type="button" data-action="select-day" data-date="${date}" aria-pressed="${selected}" ${date === dateOfDemo ? 'aria-current="date"' : ''}
      aria-label="${dateText(date, dateLong)}${date === dateOfDemo ? ', hoje na demo' : ''}, ${count === 1 ? '1 atividade' : `${count} atividades`}">
      <span>${weekday}</span><strong>${dateAt(date).getUTCDate()}</strong><i class="${count ? 'has-activity' : ''}" aria-hidden="true"></i>
    </button>`;
  }).join('')}</div>`;
}

function timeline(date, showEdit = false) {
  const entries = inDay(date);
  if (!entries.length) return '<p class="empty-state">Nenhuma atividade neste dia.</p>';
  return `<ol class="timeline">${entries.map((entry) => {
    const category = categories[entry.category];
    const edit = showEdit
      ? `<button class="icon-button" data-action="edit-activity" data-id="${entry.id}" aria-label="Editar ${safe(entry.title)}">${icon('pencil', 18)}</button>` : '';
    return `<li class="timeline-row tone-${entry.category}">
      <time datetime="${entry.date}T${entry.time}">${entry.time}</time><span class="timeline-tick" aria-hidden="true"></span>
      <div><strong>${safe(entry.title)}</strong><small>${category.label}</small></div>${edit}
    </li>`;
  }).join('')}</ol>`;
}

function gameRow(game) {
  return `<button type="button" class="game-tile" data-action="edit-game" data-id="${game.id}" aria-label="Editar ${safe(game.title)}"
    aria-describedby="game-platform-${game.id} game-status-${game.id}">
    <span class="game-art art-${game.cover}" aria-hidden="true">${game.cover ? '' : icon('gamepad-2', 28)}</span>
    <span class="game-info"><strong>${safe(game.title)}</strong><small id="game-platform-${game.id}">${safe(game.platform)}</small>
      <span id="game-status-${game.id}" class="game-status status-${game.status}"><i aria-hidden="true"></i>${gameStatuses[game.status]}</span>
    </span>
  </button>`;
}

function homePage() {
  const priority = tasks.find((task) => task.id === taskInFocus);
  const today = tasks.filter((task) => task.date === dateOfDemo);
  const completed = today.filter((task) => task.done).length;
  const previewTasks = [...today].sort((first, second) => Number(first.done) - Number(second.done)).slice(0, 4);
  const progress = today.length ? completed / today.length * 100 : 0;
  return `${pageHeading('Seu dia, à vista.', dateText(dateOfDemo, dateLong), actionButton('Nova tarefa', 'plus', 'data-action="new-task"'))}
    <section class="priority" aria-labelledby="priority-title">
      <div class="priority-copy">
        <span class="priority-label">${icon('flag', 17)} Tarefa em destaque</span>
        <h2 id="priority-title">${safe(priority.title)}</h2>
        ${actionButton(priority.done ? 'Reabrir tarefa' : 'Concluir tarefa', priority.done ? 'arrow-right' : 'check', 'data-action="toggle-priority"', 'priority-action')}
      </div>
      <div class="priority-art" aria-hidden="true"></div>
    </section>
    <div class="dashboard-grid">
      <section class="panel task-panel" aria-labelledby="today-title">
        <header class="section-header"><h2 id="today-title">Tarefas de hoje</h2>${sectionLink('tarefas', 'Ver tarefas')}</header>
        <div class="task-progress">
          <label for="today-progress"><strong>${completed} de ${today.length}</strong> concluídas</label>
          <progress id="today-progress" value="${progress}" max="100"></progress>
        </div>
        ${previewTasks.length ? `<ul class="task-list compact">${previewTasks.map((task) => taskRow(task)).join('')}</ul>` : '<p class="empty-state">Nenhuma tarefa para hoje.</p>'}
      </section>
      <section class="panel agenda-panel" aria-labelledby="agenda-title">
        <header class="section-header"><h2 id="agenda-title">Na agenda</h2>${sectionLink('rotina', 'Ver rotina')}</header>
        ${dayButtons(weekOf(dateOfDemo))}
        ${timeline(state.date)}
      </section>
    </div>
    <section class="game-preview" aria-labelledby="games-title">
      <header class="section-header"><h2 id="games-title">Sua biblioteca</h2>${sectionLink('jogos', 'Ver GameList')}</header>
      <div class="game-preview-grid">${games.slice(0, 3).map(gameRow).join('')}</div>
    </section>`;
}

function filterBar(id, searchLabel, placeholder, query, filterKind, options, active) {
  return `<div class="filters">
    <label class="search-field" for="${id}">${icon('search', 19)}<span class="sr-only">${searchLabel}</span>
      <input id="${id}" type="search" placeholder="${placeholder}" value="${safe(query)}" autocomplete="off"></label>
    <div class="filter-options" role="group" aria-label="Filtrar por status">
      ${Object.entries(options).map(([value, label]) =>
        `<button class="filter-button" type="button" data-action="${filterKind}" data-filter="${value}" aria-pressed="${active === value}">${label}</button>`).join('')}
    </div>
  </div>`;
}

function taskResults() {
  const matching = tasks.filter((task) => {
    const status = task.done ? 'done' : 'open';
    return (state.taskFilter === 'all' || state.taskFilter === status) && normalize(task.title).includes(normalize(state.taskQuery));
  });
  if (!matching.length) return '<p class="empty-state">Nenhuma tarefa encontrada. Experimente outro termo ou filtro.</p>';
  return `<ul class="task-list full-list">${matching.map((task) => taskRow(task, true)).join('')}</ul>`;
}

function tasksPage() {
  return `${pageHeading('Tarefas', 'Organize seus prazos e acompanhe o que falta concluir.', actionButton('Nova tarefa', 'plus', 'data-action="new-task"'))}
    <section class="panel list-panel" aria-label="Lista de tarefas">
      ${filterBar('task-search', 'Buscar tarefas', 'Buscar tarefas', state.taskQuery, 'filter-task', { all: 'Todas', open: 'Pendentes', done: 'Concluídas' }, state.taskFilter)}
      <div id="results">${taskResults()}</div>
    </section>`;
}

function routinePage() {
  const week = weekOf(state.date);
  return `${pageHeading('Rotina', 'Veja os compromissos da semana e abra um dia para ver os horários.', actionButton('Nova atividade', 'plus', 'data-action="new-activity"'))}
    <section class="panel calendar-panel" aria-labelledby="calendar-title">
      <header class="section-header calendar-header">
        <h2 id="calendar-title">${dateText(week[0])} a ${dateText(week[6])}</h2>
        <div class="calendar-controls">
          <button class="icon-button" data-action="week-before" aria-label="Semana anterior">${icon('chevron-left', 19)}</button>
          <button class="button secondary" data-action="week-today">Hoje</button>
          <button class="icon-button" data-action="week-next" aria-label="Próxima semana">${icon('chevron-right', 19)}</button>
        </div>
      </header>
      ${dayButtons(week)}
    </section>
    <section class="panel day-panel" aria-labelledby="day-title">
      <header class="section-header"><h2 id="day-title">${dateText(state.date, dateLong)}</h2><span class="muted">${inDay(state.date).length} ${inDay(state.date).length === 1 ? 'atividade' : 'atividades'}</span></header>
      ${timeline(state.date, true)}
    </section>`;
}

function gameResults() {
  const matching = games.filter((game) => {
    return (state.gameFilter === 'all' || state.gameFilter === game.status) && normalize(game.title).includes(normalize(state.gameQuery));
  });
  if (!matching.length) return '<p class="empty-state">Nenhum jogo encontrado. Experimente outro termo ou filtro.</p>';
  return `<div class="library-grid">${matching.map(gameRow).join('')}</div>`;
}

function gamesPage() {
  return `${pageHeading('GameList', 'Veja o que está jogando, o que quer jogar e o que já concluiu.', actionButton('Novo jogo', 'plus', 'data-action="new-game"'))}
    <section class="panel library-panel" aria-label="Biblioteca de jogos">
      ${filterBar('game-search', 'Buscar jogos', 'Buscar na biblioteca', state.gameQuery, 'filter-game', { all: 'Todos', ...gameStatuses }, state.gameFilter)}
      <div id="results">${gameResults()}</div>
    </section>`;
}

function settingsPage() {
  const themes = [
    { id: 'light', label: 'Claro', glyph: 'sun' },
    { id: 'dark', label: 'Escuro', glyph: 'moon' },
  ];
  return `${pageHeading('Configurações', 'Experimente a aparência do seu espaço.')}
    <section class="panel settings-panel" aria-labelledby="appearance-title">
      <header class="section-header"><h2 id="appearance-title">Tema da interface</h2></header>
      <div class="theme-options" role="group" aria-label="Tema da interface">
        ${themes.map(({ id, label, glyph }) => `<button class="theme-card" data-theme-choice="${id}" type="button" aria-pressed="${state.theme === id}">
          <span class="theme-sample sample-${id}" aria-hidden="true"><i></i><span><b></b><b></b></span></span>
          <span class="theme-label">${icon(glyph, 19)} ${label}<span class="theme-selected" aria-hidden="true">${icon('check', 16)}</span></span>
        </button>`).join('')}
      </div>
    </section>
    <section class="panel settings-panel" aria-labelledby="demo-title">
      <header class="section-header"><h2 id="demo-title">Sobre a demo</h2></header>
      <p class="muted">Esta prévia usa dados fictícios. Recarregue a página para voltar ao estado inicial.</p>
    </section>`;
}

const pageViews = { inicio: homePage, tarefas: tasksPage, rotina: routinePage, jogos: gamesPage, configuracoes: settingsPage };

function renderPage() {
  main.innerHTML = pageViews[state.route]();
}

function followRoute(focus = false) {
  const route = pages.find((page) => '#' + page.id === location.hash) ?? pages[0];
  state.route = route.id;
  state.date = route.id === 'inicio' ? dateOfDemo : state.date;
  navigation.innerHTML = pages.map((page) => navigationLink(page, route.id)).join('');
  document.querySelector('#page-label').textContent = route.label;
  document.title = route.label + ' | DashyLife Panorama';
  renderPage();
  if (focus) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

const editors = {
  task: { items: tasks, title: 'tarefa' },
  activity: { items: activities, title: 'atividade' },
  game: { items: games, title: 'jogo' },
};

function inputField(label, name, value = '', options = {}) {
  const { type = 'text', required = false } = options;
  return `<label class="form-field">${label}
    <input type="${type}" name="${name}" value="${safe(value)}" ${required ? 'required' : ''} ${type === 'text' ? 'maxlength="80" pattern=".*\\S.*"' : ''}>
  </label>`;
}

function selectField(label, name, options, value) {
  const fields = Object.entries(options).map(([key, text]) => `<option value="${key}" ${value === key ? 'selected' : ''}>${text}</option>`);
  return `<div class="form-field"><label for="editor-${name}">${label}</label>
    <select id="editor-${name}" name="${name}">${fields.join('')}</select>
  </div>`;
}

function openEditor(kind, id, trigger) {
  const collection = editors[kind];
  const item = collection.items.find((entry) => entry.id === id);
  const isNew = !item;
  const verbs = { task: 'Nova', activity: 'Nova', game: 'Novo' };
  editorContext = { kind, item, trigger };
  document.querySelector('#editor-title').textContent = `${isNew ? verbs[kind] : 'Editar'} ${collection.title}`;

  const fields = [inputField('Título', 'title', item?.title, { required: true })];
  if (kind === 'game') {
    fields.push(inputField('Plataforma', 'platform', item?.platform, { required: true }));
    fields.push(selectField('Status', 'status', gameStatuses, item?.status ?? 'queued'));
  } else {
    const isActivity = kind === 'activity';
    const defaultDate = isActivity ? state.date : dateOfDemo;
    fields.push(inputField(isActivity ? 'Dia' : 'Prazo', 'date', item?.date ?? defaultDate, { type: 'date', required: isActivity }));
  }
  if (kind === 'activity') {
    fields.push(inputField('Horário', 'time', item?.time ?? '09:00', { type: 'time', required: true }));
    const options = Object.fromEntries(Object.entries(categories).map(([key, { label }]) => [key, label]));
    fields.push(selectField('Categoria', 'category', options, item?.category ?? 'focus'));
  }
  document.querySelector('#editor-fields').innerHTML = fields.join('');
  editor.showModal();
  editorForm.elements.namedItem('title').focus();
}

function focusMatching(selector) {
  const target = main.querySelector(selector) ?? main.querySelector('.filter-button[aria-pressed="true"]');
  (target ?? main).focus({ preventScroll: true });
}

function toggleTask(id, selector) {
  const task = tasks.find((entry) => entry.id === id);
  task.done = !task.done;
  renderPage();
  focusMatching(selector);
  announce(task.done ? 'Tarefa concluída.' : 'Tarefa reaberta.');
}

const clicks = {
  'toggle-priority': () => toggleTask(taskInFocus, '[data-action="toggle-priority"]'),
  'select-day': (button) => {
    state.date = button.dataset.date;
    renderPage();
    focusMatching(`[data-date="${state.date}"]`);
  },
  'week-before': () => changeWeek(addDays(state.date, -7), 'week-before'),
  'week-next': () => changeWeek(addDays(state.date, 7), 'week-next'),
  'week-today': () => changeWeek(dateOfDemo, 'week-today'),
  'filter-task': (button) => filterResults(button, 'taskFilter', taskResults),
  'filter-game': (button) => filterResults(button, 'gameFilter', gameResults),
};

function changeWeek(date, action) {
  state.date = date;
  renderPage();
  focusMatching(`[data-action="${action}"]`);
  announce(document.querySelector('#calendar-title').textContent);
}

function filterResults(button, property, results) {
  state[property] = button.dataset.filter;
  button.parentElement.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-pressed', 'true');
  document.querySelector('#results').innerHTML = results();
}

main.addEventListener('click', (event) => {
  const theme = event.target.closest('[data-theme-choice]');
  if (theme) {
    state.theme = theme.dataset.themeChoice;
    document.body.dataset.theme = state.theme;
    renderPage();
    focusMatching(`[data-theme-choice="${state.theme}"]`);
    return;
  }

  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const action = trigger.dataset.action;
  const editorAction = /^(new|edit)-(task|activity|game)$/.exec(action);
  if (editorAction) {
    openEditor(editorAction[2], Number(trigger.dataset.id), trigger);
    return;
  }
  clicks[action]?.(trigger);
});

main.addEventListener('change', (event) => {
  const { task } = event.target.dataset;
  if (task) toggleTask(Number(task), `[data-task="${task}"]`);
});

main.addEventListener('input', (event) => {
  const { id, value } = event.target;
  if (id === 'task-search') {
    state.taskQuery = value;
    document.querySelector('#results').innerHTML = taskResults();
  }
  if (id === 'game-search') {
    state.gameQuery = value;
    document.querySelector('#results').innerHTML = gameResults();
  }
});

editor.addEventListener('click', (event) => {
  if (event.target.closest('[data-action="close-editor"]')) editor.close();
});

editorForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const { kind, item, trigger } = editorContext;
  const fields = Object.fromEntries(new FormData(editorForm));
  fields.title = fields.title.trim();
  if (kind === 'game') fields.platform = fields.platform.trim();
  if (item) {
    Object.assign(item, fields);
  } else {
    const details = kind === 'task' ? { done: false } : {};
    editors[kind].items.push({ id: nextId++, ...details, ...fields });
    if (kind === 'task' && state.route === 'tarefas') {
      state.taskFilter = 'all';
      state.taskQuery = '';
    }
    if (kind === 'game') {
      state.gameFilter = 'all';
      state.gameQuery = '';
    }
  }
  if (kind === 'activity') state.date = fields.date;
  const action = trigger.dataset.action;
  const selector = item ? `[data-action="${action}"][data-id="${item.id}"]` : `[data-action="${action}"]`;
  editor.close();
  renderPage();
  focusMatching(selector);
  announce(item ? 'Alterações salvas na demo.' : 'Adicionado à demo.');
});

document.querySelector('#breadcrumb-divider').innerHTML = icon('chevron-right', 15);
document.querySelector('[data-action="close-editor"]').innerHTML = icon('x', 20);
document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});
window.addEventListener('hashchange', () => followRoute(true));
followRoute();
