(() => {
  const SESSIONS = 'lifeos:timer:sessions';
  const ACTIVITIES = 'lifeos:timer:activities';
  const SETTINGS = 'lifeos:timer:pomodoro-settings';
  const ACTIVE = 'lifeos:timer:active-session';
  const defaults = { workDuration: 25, shortBreakDuration: 5, longBreakDuration: 15, sessionsBeforeLongBreak: 4, autoStartBreaks: false, autoStartWork: false };
  const defaultActivities = [
    { id: 'work', name: 'Работа', color: '#718cff', isArchived: false },
    { id: 'study', name: 'Обучение', color: '#9b7aff', isArchived: false },
    { id: 'reading', name: 'Чтение', color: '#35bf91', isArchived: false }
  ];
  let root, widgetId = null, mode = 'pomodoro', phase = 'work', tab = 'timer';
  let settings = read(SETTINGS, defaults), activities = read(ACTIVITIES, defaultActivities), sessions = read(SESSIONS, []);
  let running = false, elapsed = 0, startedAt = null, startedMs = 0, activityId = activities.find(x => !x.isArchived)?.id || '';
  let completedPomodoros = 0, showSettings = false, newActivity = '', interval = null;

  function read(key, fallback) { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } }
  function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  function esc(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function fmtTime(value) { return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`; }
  function fmtDuration(value) { const h = Math.floor(value / 3600), m = Math.floor((value % 3600) / 60); return h ? `${h} ч ${m} мин` : `${m} мин`; }
  function planned() { return mode === 'activity' ? 0 : (phase === 'work' ? settings.workDuration : phase === 'shortBreak' ? settings.shortBreakDuration : settings.longBreakDuration) * 60; }
  function visibleActivities() { return activities.filter(x => !x.isArchived); }
  function localDateKey(value) { const date = value instanceof Date ? value : new Date(value); return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
  function todaySessions() { const key = localDateKey(new Date()); return sessions.filter(x => x.status === 'completed' && localDateKey(x.finishedAt) === key); }
  function completedSessions() { return sessions.filter(x => x.status === 'completed'); }
  function saveSession(status) {
    if (elapsed > 0 && startedAt) {
      sessions.unshift({ id: crypto.randomUUID(), mode, activityId: mode === 'activity' ? activityId : undefined, activityName: mode === 'activity' ? activities.find(x => x.id === activityId)?.name : 'Pomodoro', startedAt, finishedAt: new Date().toISOString(), plannedDuration: mode === 'pomodoro' ? planned() : elapsed, actualDuration: elapsed, status });
      write(SESSIONS, sessions);
    }
  }
  function persistActive() { write(ACTIVE, { mode, phase, elapsed, startedAt, startedMs, running, activityId, completedPomodoros }); }
  function resetTimer() { running = false; elapsed = 0; startedAt = null; startedMs = 0; localStorage.removeItem(ACTIVE); if (interval) clearInterval(interval); interval = null; }
  function start() { if (running) return; if (!startedAt) startedAt = new Date().toISOString(); startedMs = Date.now() - elapsed * 1000; running = true; persistActive(); if (!interval) interval = setInterval(tick, 1000); render(); }
  function pause() { if (running) elapsed = Math.max(0, Math.floor((Date.now() - startedMs) / 1000)); running = false; persistActive(); render(); }
  function finish(status) { saveSession(status); resetTimer(); if (mode === 'pomodoro') phase = 'work'; render(); }
  function completePomodoro() {
    saveSession('completed'); completedPomodoros += 1; resetTimer();
    phase = completedPomodoros % Math.max(1, settings.sessionsBeforeLongBreak) === 0 ? 'longBreak' : 'shortBreak';
    if (settings.autoStartBreaks) start(); else render();
  }
  function tick() {
    if (!running) return;
    elapsed = Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
    if (mode === 'pomodoro' && elapsed >= planned()) {
      if (phase === 'work') completePomodoro();
      else { resetTimer(); phase = 'work'; if (settings.autoStartWork) start(); else render(); }
      return;
    }
    updateClock();
  }
  function updateClock() {
    const clock = root?.querySelector('[data-clock]');
    const label = root?.querySelector('[data-clock-label]');
    if (clock) clock.textContent = fmtTime(mode === 'activity' ? elapsed : Math.max(0, planned() - elapsed));
    if (label) label.textContent = mode === 'activity' ? 'прошло' : 'осталось';
    const progress = root?.querySelector('[data-progress]');
    if (progress) { const pct = mode === 'activity' ? 0 : Math.min(100, elapsed / Math.max(1, planned()) * 100); progress.style.background = `conic-gradient(var(--accent) ${pct}%, var(--line) ${pct}% 100%)`; }
  }
  function renderWidget(id) {
    const done = completedSessions(), today = todaySessions();
    const isCount = id === 'timer.sessions-today', isTotal = id === 'timer.total-focus';
    const value = isCount ? String(today.length) : fmtDuration((isTotal ? done : today).reduce((sum, item) => sum + item.actualDuration, 0));
    const title = isCount ? 'Сессий сегодня' : isTotal ? 'Всего времени фокуса' : 'Время фокуса сегодня';
    root.innerHTML = `<div class="dashboard timer-page" style="padding:8px"><div class="overline">TIMER</div><h2 style="margin:10px 0;font-size:calc(var(--font-scale, 1) * 13px)">${title}</h2><strong style="font-size:calc(var(--font-scale, 1) * 27px);font-variant-numeric:tabular-nums">${value}</strong><p style="color:var(--muted);font-size:calc(var(--font-scale, 1) * 10px);margin-top:6px">По завершённым сессиям</p></div>`;
  }
  function render() {
    if (!root || widgetId) return;
    const today = todaySessions(), done = completedSessions(), total = done.reduce((s, x) => s + x.actualDuration, 0);
    const currentActivity = activities.find(x => x.id === activityId);
    const label = phase === 'work' ? 'ВРЕМЯ ФОКУСА' : phase === 'shortBreak' ? 'КОРОТКИЙ ПЕРЕРЫВ' : 'ДЛИННЫЙ ПЕРЕРЫВ';
    const history = sessions.slice(0, 12);
    root.innerHTML = `<div class="dashboard timer-page">
      <div class="page-heading"><div><div class="overline">ПАКЕТ LIFEOS · TIMER</div><h1>Таймер</h1><p>Фокусируйтесь на задачах и отслеживайте потраченное время.</p></div><button class="secondary-button" data-action="settings">⚙ Настройки</button></div>
      <div class="timer-tabs"><button data-tab="timer" class="${tab === 'timer' ? 'active' : ''}">Таймер</button><button data-tab="history" class="${tab === 'history' ? 'active' : ''}">История</button><button data-tab="activities" class="${tab === 'activities' ? 'active' : ''}">Занятия</button></div>
      ${showSettings ? `<section class="panel timer-settings"><div class="panel-heading"><h2>Настройки Pomodoro</h2><button class="text-link" data-action="reset-settings">Сбросить</button></div><div class="settings-grid">
        ${[['workDuration','Работа, мин'],['shortBreakDuration','Короткий перерыв, мин'],['longBreakDuration','Длинный перерыв, мин'],['sessionsBeforeLongBreak','Сессий до длинного перерыва']].map(([key,title]) => `<label>${title}<input type="number" min="1" data-setting="${key}" value="${settings[key]}" /></label>`).join('')}
      </div><div class="settings-toggles"><label><input type="checkbox" data-setting="autoStartBreaks" ${settings.autoStartBreaks ? 'checked' : ''}/> Автоматически запускать перерывы</label><label><input type="checkbox" data-setting="autoStartWork" ${settings.autoStartWork ? 'checked' : ''}/> Автоматически запускать работу после перерыва</label></div></section>` : ''}
      ${tab === 'timer' ? `<section class="timer-main panel"><div class="timer-mode-switch"><button data-mode="pomodoro" class="${mode === 'pomodoro' ? 'selected' : ''}">Pomodoro</button><button data-mode="activity" class="${mode === 'activity' ? 'selected' : ''}">Занятие</button></div>
        ${mode === 'pomodoro' ? `<div class="timer-phase-label">${label}</div>` : `<div class="activity-select-wrap"><label>Занятие<select data-activity-select ${running ? 'disabled' : ''}>${visibleActivities().map(x => `<option value="${esc(x.id)}" ${x.id === activityId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label></div>`}
        <div class="timer-display"><div data-progress class="timer-progress"><div><strong data-clock>${fmtTime(mode === 'activity' ? elapsed : Math.max(0, planned() - elapsed))}</strong><small data-clock-label>${mode === 'activity' ? 'прошло' : 'осталось'}</small></div></div></div>
        ${mode === 'pomodoro' ? `<div class="pomodoro-dots">${Array.from({length:settings.sessionsBeforeLongBreak},(_,i)=>`<span class="${i < completedPomodoros % settings.sessionsBeforeLongBreak ? 'done' : ''}"></span>`).join('')}</div>` : ''}
        <div class="timer-controls">${running ? `<button class="primary-button" data-action="pause">Пауза</button>` : `<button class="primary-button" data-action="start">${elapsed > 0 ? 'Продолжить' : 'Начать'}</button>`}${mode === 'pomodoro' && phase === 'work' ? `<button class="secondary-button" data-action="complete" ${elapsed ? '' : 'disabled'}>Завершить сессию</button>` : `<button class="secondary-button" data-action="finish" ${elapsed ? '' : 'disabled'}>Завершить</button>`}<button class="quiet-button" data-action="interrupt" ${elapsed ? '' : 'disabled'}>Прервать</button></div>
        <p class="timer-hint">${mode === 'activity' ? 'Время занятия учитывается до нажатия «Завершить».' : 'Завершённые рабочие интервалы попадут в историю и статистику.'}</p></section>
        <div class="timer-stat-grid"><article class="panel timer-stat"><small>СЕГОДНЯ</small><strong>${fmtDuration(today.reduce((s,x)=>s+x.actualDuration,0))}</strong><span>${today.length} сессий</span></article><article class="panel timer-stat"><small>ЗА ВСЁ ВРЕМЯ</small><strong>${fmtDuration(total)}</strong><span>${done.length} завершённых сессий</span></article><article class="panel timer-stat"><small>СРЕДНЯЯ СЕССИЯ</small><strong>${done.length ? fmtDuration(Math.round(total/done.length)) : '0 мин'}</strong><span>По завершённым сессиям</span></article></div>` : ''}
      ${tab === 'history' ? `<section class="panel timer-history"><div class="panel-heading"><h2>История сессий</h2><span class="extension-total">${sessions.length} записей</span></div>${history.length ? history.map(x=>`<div class="history-row"><span class="history-dot ${x.status}"></span><div><b>${esc(x.activityName || 'Pomodoro')}</b><small>${new Date(x.startedAt).toLocaleString('ru-RU')}</small></div><strong>${fmtDuration(x.actualDuration)}</strong><span class="history-status ${x.status}">${x.status === 'completed' ? 'Завершена' : 'Прервана'}</span></div>`).join('') : '<div class="empty-catalog">Завершённых сессий пока нет.</div>'}</section>` : ''}
      ${tab === 'activities' ? `<section class="panel timer-activities"><div class="panel-heading"><h2>Мои занятия</h2></div><div class="add-activity"><input data-new-activity placeholder="Название нового занятия" value="${esc(newActivity)}"/><button class="primary-button" data-action="add-activity">Добавить</button></div>${visibleActivities().map(x=>`<div class="activity-row"><span class="activity-color" style="background:${esc(x.color)}"></span><b>${esc(x.name)}</b><button class="text-link" data-archive="${esc(x.id)}">Архивировать</button></div>`).join('')}</section>` : ''}
    </div>`;
    updateClock();
  }
  function changeMode(next) { resetTimer(); mode = next; phase = 'work'; render(); }
  function handleClick(event) {
    const button = event.target.closest('button'); if (!button) return;
    if (button.dataset.tab) { tab = button.dataset.tab; render(); return; }
    if (button.dataset.mode) { changeMode(button.dataset.mode); return; }
    if (button.dataset.archive) { activities = activities.map(x => x.id === button.dataset.archive ? {...x,isArchived:true} : x); write(ACTIVITIES, activities); if (activityId === button.dataset.archive) activityId = visibleActivities()[0]?.id || ''; render(); return; }
    switch (button.dataset.action) {
      case 'settings': showSettings = !showSettings; render(); break;
      case 'reset-settings': settings = {...defaults}; write(SETTINGS, settings); render(); break;
      case 'start': start(); break;
      case 'pause': pause(); break;
      case 'complete': completePomodoro(); break;
      case 'finish': finish('completed'); break;
      case 'interrupt': finish('interrupted'); break;
      case 'add-activity': { const input = root.querySelector('[data-new-activity]'); const name = input?.value.trim(); if (!name) return; const item = {id:crypto.randomUUID(),name,color:'#8d72ff',isArchived:false}; activities.push(item); write(ACTIVITIES,activities); activityId=item.id; newActivity=''; render(); break; }
    }
  }
  function handleChange(event) {
    const target = event.target;
    if (target.matches('[data-activity-select]')) { activityId = target.value; return; }
    if (target.matches('[data-setting]')) { const key = target.dataset.setting; settings = {...settings,[key]: target.type === 'checkbox' ? target.checked : Math.max(1, Number(target.value) || 1)}; write(SETTINGS, settings); render(); }
  }
  function handleInput(event) { if (event.target.matches('[data-new-activity]')) newActivity = event.target.value; }
  function refreshWidget() { if (root && widgetId) renderWidget(widgetId); }
  function restoreActive() {
    const saved = read(ACTIVE, null);
    if (!saved || typeof saved !== 'object') return;
    mode = saved.mode === 'activity' ? 'activity' : 'pomodoro';
    phase = ['work','shortBreak','longBreak'].includes(saved.phase) ? saved.phase : 'work';
    elapsed = Math.max(0, Number(saved.elapsed) || 0);
    startedAt = typeof saved.startedAt === 'string' ? saved.startedAt : null;
    startedMs = Number(saved.startedMs) || 0;
    activityId = saved.activityId || activityId;
    completedPomodoros = Math.max(0, Number(saved.completedPomodoros) || 0);
    running = Boolean(saved.running);
    if (running && startedMs) {
      elapsed = Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
      if (mode === 'pomodoro' && elapsed >= planned()) {
        if (phase === 'work') completePomodoro();
        else { resetTimer(); phase = 'work'; if (settings.autoStartWork) start(); }
      }
    }
    if (running && !interval) interval = setInterval(tick, 1000);
    else if (!running && !startedAt) localStorage.removeItem(ACTIVE);
  }
  function mount(node, props = {}) {
    root = node; widgetId = props.widgetId || null;
    if (widgetId) { window.addEventListener('lifeos:timer-updated', refreshWidget); renderWidget(widgetId); return; }
    restoreActive();
    root.addEventListener('click', handleClick); root.addEventListener('change', handleChange); root.addEventListener('input', handleInput); render();
  }
  function unmount() { if (running) persistActive(); if (interval) { clearInterval(interval); interval = null; } window.removeEventListener('lifeos:timer-updated', refreshWidget); if (root) { root.removeEventListener('click',handleClick); root.removeEventListener('change',handleChange); root.removeEventListener('input',handleInput); } root=null; }
  window.__lifeosMount = mount;
  window.__lifeosUnmount = unmount;
})();
