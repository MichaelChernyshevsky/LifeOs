(() => {
  const KEY = "lifeos.sport.data";
  let root = null, widgetId = null, activeTab = "overview";
  const DEFAULT_ACTIVITY_TYPES = [
    { id:"running", title:"Бег", icon:"🏃", color:"#22C55E", createdAt:0 },
    { id:"cycling", title:"Велосипед", icon:"🚴", color:"#3B82F6", createdAt:0 },
    { id:"rowing", title:"Гребля", icon:"🚣", color:"#06B6D4", createdAt:0 },
    { id:"walking", title:"Ходьба", icon:"🚶", color:"#F59E0B", createdAt:0 },
    { id:"swimming", title:"Плавание", icon:"🏊", color:"#8B5CF6", createdAt:0 }
  ];
  const DEFAULT_WORKOUT_TYPES = [
    { id:"strength", title:"Силовая", icon:"💪", color:"#EF4444", createdAt:0 },
    { id:"pilates", title:"Пилатес", icon:"🧘", color:"#A855F7", createdAt:0 },
    { id:"cardio", title:"Кардио", icon:"❤️", color:"#F97316", createdAt:0 },
    { id:"stretching", title:"Растяжка", icon:"🤸", color:"#14B8A6", createdAt:0 }
  ];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const uid = () => crypto.randomUUID();
  const read = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      return {
        workouts: Array.isArray(raw?.workouts) ? raw.workouts : [],
        activityTypes: Array.isArray(raw?.activityTypes) ? raw.activityTypes : DEFAULT_ACTIVITY_TYPES,
        workoutTypes: Array.isArray(raw?.workoutTypes) ? raw.workoutTypes : DEFAULT_WORKOUT_TYPES
      };
    } catch { return { workouts:[], activityTypes:DEFAULT_ACTIVITY_TYPES, workoutTypes:DEFAULT_WORKOUT_TYPES }; }
  };
  const write = data => {
    localStorage.setItem(KEY, JSON.stringify(data));
    window.dispatchEvent(new Event("lifeos:sport-updated"));
    render();
  };
  const duration = seconds => {
    const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60);
    return h ? `${h} ч ${m} мин` : `${m} мин`;
  };
  const dateLabel = value => new Date(Number(value)).toLocaleDateString("ru-RU", { day:"numeric", month:"short", year:"numeric" });
  const totals = data => ({
    distance: data.workouts.reduce((sum, item) => sum + (Number(item.distance) || 0), 0),
    duration: data.workouts.reduce((sum, item) => sum + (Number(item.duration) || 0), 0)
  });
  function renderWidget(data) {
    const now = new Date(), weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 6); weekStart.setHours(0,0,0,0);
    const total = totals(data);
    const week = data.workouts.filter(x => Number(x.date) >= weekStart.getTime() && Number(x.date) <= now.getTime());
    const isDistance = widgetId === "sport.distance-total";
    const isDuration = widgetId === "sport.duration-total";
    const value = isDistance ? `${total.distance.toFixed(1)} км` : isDuration ? duration(total.duration) : String(week.length);
    const title = isDistance ? "Общая дистанция" : isDuration ? "Время тренировок" : "Тренировок за 7 дней";
    root.innerHTML = `<div class="sport-page" style="padding:12px;color:var(--text)"><div class="overline">SPORT</div><h2 style="margin:10px 0;font-size:calc(var(--font-scale, 1) * 13px)">${title}</h2><strong style="font-size:calc(var(--font-scale, 1) * 27px);font-variant-numeric:tabular-nums">${esc(value)}</strong><p style="color:var(--muted);font-size:calc(var(--font-scale, 1) * 10px);margin-top:6px">По сохранённым тренировкам</p></div>`;
  }
  function renderPage(data) {
    const total = totals(data);
    const sorted = [...data.workouts].sort((a,b) => Number(b.date)-Number(a.date));
    const today = new Date(); today.setHours(0,0,0,0);
    const todayItems = data.workouts.filter(x => Number(x.date) >= today.getTime());
    const tabs = [["overview","Обзор"],["workouts","Тренировки"],["types","Типы активности"]];
    const tabMarkup = tabs.map(([id,label]) => `<button type="button" data-tab="${id}" class="sport-runtime-tab ${activeTab===id?"active":""}">${label}</button>`).join("");
    const workoutRows = sorted.length ? sorted.map(item => `<article class="sport-runtime-row">
      <div class="sport-runtime-row-icon">${esc(data.activityTypes.find(x=>x.id===item.activityTypeId)?.icon || "🏅")}</div>
      <div class="sport-runtime-row-main"><strong>${esc(item.title || item.activityTypeTitle || "Тренировка")}</strong><small>${esc(item.activityTypeTitle || "Активность")} · ${esc(item.workoutTypeTitle || "Тренировка")} · ${dateLabel(item.date)}</small></div>
      <div class="sport-runtime-row-values"><strong>${duration(Number(item.duration)||0)}</strong><small>${Number(item.distance)||0} км</small></div>
      <button type="button" class="sport-runtime-delete" data-delete="${esc(item.id)}" aria-label="Удалить тренировку">×</button>
    </article>`).join("") : `<div class="sport-runtime-empty">Пока нет тренировок. Добавьте первую запись.</div>`;
    let body = "";
    if (activeTab === "overview") {
      body = `<div class="sport-runtime-metrics">
        <div class="sport-runtime-card"><small>Всего тренировок</small><strong>${data.workouts.length}</strong></div>
        <div class="sport-runtime-card"><small>Общая дистанция</small><strong>${total.distance.toFixed(1)} км</strong></div>
        <div class="sport-runtime-card"><small>Общее время</small><strong>${duration(total.duration)}</strong></div>
        <div class="sport-runtime-card"><small>Сегодня</small><strong>${todayItems.length}</strong></div>
      </div><section class="sport-runtime-section"><div class="sport-runtime-section-head"><h2>Последние тренировки</h2><button type="button" data-tab="workouts">Все тренировки</button></div>${workoutRows}</section>`;
    } else if (activeTab === "workouts") {
      body = `<section class="sport-runtime-section"><div class="sport-runtime-section-head"><h2>История тренировок</h2><button type="button" data-open-form>＋ Добавить</button></div>${workoutRows}</section>`;
    } else {
      body = `<div class="sport-runtime-type-grid"><section class="sport-runtime-section"><h2>Активности</h2>${data.activityTypes.map(x=>`<div class="sport-runtime-type">${esc(x.icon)} <span>${esc(x.title)}</span></div>`).join("")}</section><section class="sport-runtime-section"><h2>Типы тренировок</h2>${data.workoutTypes.map(x=>`<div class="sport-runtime-type">${esc(x.icon)} <span>${esc(x.title)}</span></div>`).join("")}</section></div>`;
    }
    root.innerHTML = `<div class="sport-runtime-page">
      <header class="sport-runtime-heading"><div><div class="overline">LIFEOS · SPORT</div><h1>Спорт</h1><p>Тренировки, активность и спортивная статистика.</p></div><button type="button" class="sport-runtime-primary" data-open-form>＋ Добавить тренировку</button></header>
      <nav class="sport-runtime-tabs">${tabMarkup}</nav>${body}
      <dialog class="sport-runtime-dialog"><form method="dialog" class="sport-runtime-form" id="sport-runtime-form">
        <div class="sport-runtime-form-head"><h2>Новая тренировка</h2><button type="button" data-close-form>×</button></div>
        <label>Название<input name="title" placeholder="Например, Утренняя пробежка"></label>
        <div class="sport-runtime-form-grid">
          <label>Активность<select name="activityTypeId">${data.activityTypes.map(x=>`<option value="${esc(x.id)}">${esc(x.icon)} ${esc(x.title)}</option>`).join("")}</select></label>
          <label>Тип тренировки<select name="workoutTypeId">${data.workoutTypes.map(x=>`<option value="${esc(x.id)}">${esc(x.icon)} ${esc(x.title)}</option>`).join("")}</select></label>
          <label>Дата<input name="date" type="datetime-local" value="${new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)}"></label>
          <label>Длительность, мин<input name="minutes" type="number" min="0" value="30"></label>
          <label>Дистанция, км<input name="distance" type="number" min="0" step="0.1" value="0"></label>
        </div><label>Заметки<textarea name="notes" rows="3" placeholder="Дополнительная информация"></textarea></label>
        <div class="sport-runtime-form-actions"><button type="button" data-close-form>Отмена</button><button type="submit" class="sport-runtime-primary">Сохранить</button></div>
      </form></dialog>
    </div>`;
    root.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => { activeTab = button.dataset.tab; render(); }));
    root.querySelectorAll("[data-open-form]").forEach(button => button.addEventListener("click", () => root.querySelector("dialog")?.showModal()));
    root.querySelectorAll("[data-close-form]").forEach(button => button.addEventListener("click", () => root.querySelector("dialog")?.close()));
    root.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", () => {
      const next = read(); next.workouts = next.workouts.filter(x => x.id !== button.dataset.delete); write(next);
    }));
    root.querySelector("#sport-runtime-form")?.addEventListener("submit", event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const activity = data.activityTypes.find(x=>x.id===form.get("activityTypeId"));
      const kind = data.workoutTypes.find(x=>x.id===form.get("workoutTypeId"));
      if (!activity || !kind) return;
      const now = Date.now();
      const item = { id:uid(), title:String(form.get("title")||"").trim(), activityTypeId:activity.id, activityTypeTitle:activity.title, workoutTypeId:kind.id, workoutTypeTitle:kind.title, date:new Date(String(form.get("date"))).getTime()||now, duration:Math.max(0,Number(form.get("minutes"))||0)*60, distance:Math.max(0,Number(form.get("distance"))||0), notes:String(form.get("notes")||""), createdAt:now, updatedAt:now };
      const next = read(); next.workouts.unshift(item); write(next); activeTab="workouts";
    });
  }
  function render() {
    if (!root) return;
    const data = read();
    if (widgetId) renderWidget(data); else renderPage(data);
  }
  function mount(node, props = {}) {
    root = node; widgetId = props.widgetId || null; activeTab = "overview";
    window.addEventListener("lifeos:sport-updated", render);
    render();
  }
  function unmount() {
    window.removeEventListener("lifeos:sport-updated", render);
    root = null; widgetId = null;
  }
  window.__lifeosMount = mount;
  window.__lifeosUnmount = unmount;
})();