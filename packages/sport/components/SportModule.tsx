import { useMemo, useState } from "react";
import { Activity, Bike, CalendarDays, Clock3, Dumbbell, Footprints, Plus, Route, Trash2, Pencil, X, Save, TrendingUp } from "lucide-react";
import "../global.css";
import { getData, saveData, type SportWorkout, type SportActivityType, type SportWorkoutType } from "../data";

type Page = "overview" | "workouts" | "types";
const todayStart = () => { const d = new Date(); d.setHours(0,0,0,0); return d.getTime(); };
const fmtDuration = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} ч ${m} мин` : `${m} мин`;
};
const fmtDate = (n: number) => new Date(n).toLocaleDateString("ru-RU", { day:"numeric", month:"short", year:"numeric" });
const dateInput = (n: number) => {
  const d = new Date(n - new Date(n).getTimezoneOffset() * 60000);
  return d.toISOString().slice(0,16);
};
const uid = () => crypto.randomUUID();

export default function SportModule() {
  const [data, setData] = useState(getData);
  const [page, setPage] = useState<Page>("overview");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [typeTab, setTypeTab] = useState<"activity"|"workout">("activity");
  const [newType, setNewType] = useState("");
  const [form, setForm] = useState({
    title:"", activityTypeId:"running", workoutTypeId:"cardio",
    date:dateInput(Date.now()), hours:"0", minutes:"30", distance:"0", notes:""
  });
  const persist = (next: typeof data) => { saveData(next); setData(next); };
  const activities = data.activityTypes;
  const workoutTypes = data.workoutTypes;
  const sorted = useMemo(() => [...data.workouts].sort((a,b)=>b.date-a.date), [data.workouts]);
  const weekStart = (() => { const d = new Date(); d.setDate(d.getDate()-6); d.setHours(0,0,0,0); return d.getTime(); })();
  const week = data.workouts.filter(x => x.date >= weekStart);
  const today = data.workouts.filter(x => x.date >= todayStart());
  const totalDistance = data.workouts.reduce((s,x)=>s+x.distance,0);
  const totalDuration = data.workouts.reduce((s,x)=>s+x.duration,0);
  const averageDistance = data.workouts.length ? totalDistance / data.workouts.length : 0;
  const filtered = filter === "all" ? sorted : sorted.filter(x=>x.activityTypeId===filter || x.workoutTypeId===filter);

  const openCreate = () => {
    setEditing(null);
    setForm({title:"",activityTypeId:activities[0]?.id || "",workoutTypeId:workoutTypes[0]?.id || "",date:dateInput(Date.now()),hours:"0",minutes:"30",distance:"0",notes:""});
    setModal(true);
  };
  const openEdit = (w: SportWorkout) => {
    setEditing(w.id);
    setForm({title:w.title,activityTypeId:w.activityTypeId,workoutTypeId:w.workoutTypeId,date:dateInput(w.date),hours:String(Math.floor(w.duration/3600)),minutes:String(Math.floor((w.duration%3600)/60)),distance:String(w.distance),notes:w.notes});
    setModal(true);
  };
  const saveWorkout = () => {
    const activity = activities.find(x=>x.id===form.activityTypeId);
    const kind = workoutTypes.find(x=>x.id===form.workoutTypeId);
    if (!activity || !kind || !form.date) return;
    const now = Date.now();
    const item: SportWorkout = {
      id: editing || uid(), title:form.title.trim(), activityTypeId:activity.id, activityTypeTitle:activity.title,
      workoutTypeId:kind.id, workoutTypeTitle:kind.title, date:new Date(form.date).getTime(),
      duration:Math.max(0,Number(form.hours)||0)*3600+Math.max(0,Number(form.minutes)||0)*60,
      distance:Math.max(0,Number(form.distance)||0), notes:form.notes.trim(),
      createdAt: editing ? data.workouts.find(x=>x.id===editing)?.createdAt || now : now, updatedAt:now
    };
    persist({...data,workouts:editing ? data.workouts.map(x=>x.id===editing?item:x) : [item,...data.workouts]});
    setModal(false);
  };
  const deleteWorkout = (id:string) => {
    if (!window.confirm("Удалить эту тренировку?")) return;
    persist({...data,workouts:data.workouts.filter(x=>x.id!==id)});
  };
  const addType = () => {
    const title = newType.trim(); if (!title) return;
    if (typeTab==="activity") {
      const item: SportActivityType = {id:uid(),title,icon:"🏅",color:"#3B82F6",createdAt:Date.now(),isCustom:true};
      persist({...data,activityTypes:[...activities,item]});
    } else {
      const item: SportWorkoutType = {id:uid(),title,icon:"🏋️",color:"#8B5CF6",createdAt:Date.now(),isCustom:true};
      persist({...data,workoutTypes:[...workoutTypes,item]});
    }
    setNewType("");
  };
  const removeType = (id:string) => {
    if (!window.confirm("Удалить пользовательский тип? Существующие тренировки сохранят название типа.")) return;
    if(typeTab==="activity") persist({...data,activityTypes:activities.filter(x=>x.id!==id)});
    else persist({...data,workoutTypes:workoutTypes.filter(x=>x.id!==id)});
  };

  return <div className="dashboard sport-page">
    <div className="page-heading">
      <div><h1>Спорт</h1><p>Тренировки, активность и прогресс.</p></div>
      <button className="primary-button sport-add-button" onClick={openCreate}><Plus size={16}/> Добавить тренировку</button>
    </div>
    <div className="sport-tabs">
      <button className={page==="overview"?"active":""} onClick={()=>setPage("overview")}>Обзор</button>
      <button className={page==="workouts"?"active":""} onClick={()=>setPage("workouts")}>Тренировки <span>{data.workouts.length}</span></button>
      <button className={page==="types"?"active":""} onClick={()=>setPage("types")}>Виды и типы</button>
    </div>

    {page==="overview" && <>
      <div className="sport-metrics">
        <article className="panel sport-metric"><span className="sport-metric-icon green"><Activity/></span><small>ТРЕНИРОВОК ЗА 7 ДНЕЙ</small><strong>{week.length}</strong><span>Из них сегодня: {today.length}</span></article>
        <article className="panel sport-metric"><span className="sport-metric-icon blue"><Route/></span><small>ОБЩАЯ ДИСТАНЦИЯ</small><strong>{totalDistance.toFixed(1)} <i>км</i></strong><span>Среднее: {averageDistance.toFixed(1)} км</span></article>
        <article className="panel sport-metric"><span className="sport-metric-icon purple"><Clock3/></span><small>ВРЕМЯ ТРЕНИРОВОК</small><strong>{fmtDuration(totalDuration)}</strong><span>За всё время</span></article>
        <article className="panel sport-metric"><span className="sport-metric-icon orange"><TrendingUp/></span><small>ВСЕГО ТРЕНИРОВОК</small><strong>{data.workouts.length}</strong><span>Сохранено в истории</span></article>
      </div>
      <div className="sport-overview-grid">
        <section className="panel">
          <div className="panel-heading"><h2><CalendarDays size={17}/> Последние тренировки</h2><button className="text-link" onClick={()=>setPage("workouts")}>Вся история →</button></div>
          {sorted.slice(0,5).length ? sorted.slice(0,5).map(w=><WorkoutRow key={w.id} item={w} onEdit={openEdit} onDelete={deleteWorkout}/>) : <div className="sport-empty"><Activity size={25}/><b>Пока нет тренировок</b><span>Добавьте первую запись, чтобы увидеть статистику.</span><button className="primary-button" onClick={openCreate}>Добавить тренировку</button></div>}
        </section>
        <section className="panel">
          <div className="panel-heading"><h2><TrendingUp size={17}/> Активность за неделю</h2><span className="sport-muted">Последние 7 дней</span></div>
          <div className="sport-week-chart">
            {Array.from({length:7},(_,i)=>{
              const d=new Date(); d.setDate(d.getDate()-(6-i)); d.setHours(0,0,0,0);
              const next=d.getTime()+86400000;
              const count=data.workouts.filter(x=>x.date>=d.getTime()&&x.date<next).length;
              const max=Math.max(1,...Array.from({length:7},(_,j)=>{const t=new Date();t.setDate(t.getDate()-(6-j));t.setHours(0,0,0,0);return data.workouts.filter(x=>x.date>=t.getTime()&&x.date<t.getTime()+86400000).length;}));
              return <div className="sport-week-day" key={i}><strong>{count||""}</strong><div className="sport-bar-track"><i style={{height:`${Math.max(count?12:3,count/max*100)}%`}}/></div><small>{d.toLocaleDateString("ru-RU",{weekday:"short"}).replace(".","")}</small></div>;
            })}
          </div>
          <div className="sport-chart-caption">Количество записанных тренировок по дням</div>
        </section>
      </div>
    </>}

    {page==="workouts" && <section className="panel sport-workouts-panel">
      <div className="panel-heading"><h2>История тренировок</h2><select className="select-pill" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Все тренировки</option><optgroup label="Виды активности">{activities.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</optgroup><optgroup label="Типы тренировок">{workoutTypes.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</optgroup></select></div>
      {filtered.length ? filtered.map(w=><WorkoutRow key={w.id} item={w} onEdit={openEdit} onDelete={deleteWorkout}/>) : <div className="sport-empty"><Activity size={25}/><b>Записей пока нет</b><span>Измените фильтр или добавьте тренировку.</span><button className="primary-button" onClick={openCreate}>Добавить тренировку</button></div>}
    </section>}

    {page==="types" && <section className="panel sport-types-panel">
      <div className="sport-type-switch"><button className={typeTab==="activity"?"active":""} onClick={()=>setTypeTab("activity")}>Виды активности</button><button className={typeTab==="workout"?"active":""} onClick={()=>setTypeTab("workout")}>Типы тренировок</button></div>
      <p className="sport-type-help">{typeTab==="activity"?"Например: бег, велосипед, гребля или плавание.":"Например: силовая, пилатес, кардио или растяжка."}</p>
      <div className="sport-add-type"><input value={newType} onChange={e=>setNewType(e.target.value)} placeholder={typeTab==="activity"?"Название нового вида активности":"Название нового типа тренировки"} onKeyDown={e=>e.key==="Enter"&&addType()}/><button className="primary-button" onClick={addType}><Plus size={15}/> Добавить</button></div>
      <div className="sport-type-list">{(typeTab==="activity"?activities:workoutTypes).map(x=><div className="sport-type-item" key={x.id}><span className="sport-type-emoji">{x.icon}</span><b>{x.title}</b><span className="sport-type-tag">{x.isCustom?"Пользовательский":"Стандартный"}</span>{x.isCustom&&<button className="icon-quiet" title="Удалить" onClick={()=>removeType(x.id)}><Trash2 size={16}/></button>}</div>)}</div>
    </section>}

    {modal && <div className="sport-modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setModal(false)}>
      <section className="sport-modal">
        <div className="sport-modal-heading"><div><div className="overline">ИСТОРИЯ АКТИВНОСТИ</div><h2>{editing?"Изменить тренировку":"Новая тренировка"}</h2></div><button className="icon-quiet" onClick={()=>setModal(false)}><X/></button></div>
        <div className="sport-form-grid">
          <label className="sport-field full">Название <input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Например, Утренняя пробежка"/></label>
          <label className="sport-field">Вид активности<select value={form.activityTypeId} onChange={e=>setForm({...form,activityTypeId:e.target.value})}>{activities.map(x=><option key={x.id} value={x.id}>{x.icon} {x.title}</option>)}</select></label>
          <label className="sport-field">Тип тренировки<select value={form.workoutTypeId} onChange={e=>setForm({...form,workoutTypeId:e.target.value})}>{workoutTypes.map(x=><option key={x.id} value={x.id}>{x.icon} {x.title}</option>)}</select></label>
          <label className="sport-field full">Дата и время <input type="datetime-local" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label>
          <div className="sport-field full"><span>Продолжительность</span><div className="sport-duration-input"><label><input type="number" min="0" value={form.hours} onChange={e=>setForm({...form,hours:e.target.value})}/> ч</label><label><input type="number" min="0" max="59" value={form.minutes} onChange={e=>setForm({...form,minutes:e.target.value})}/> мин</label></div></div>
          <label className="sport-field full">Дистанция, км <input type="number" min="0" step="0.01" value={form.distance} onChange={e=>setForm({...form,distance:e.target.value})}/></label>
          <label className="sport-field full">Заметки <textarea rows={3} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Самочувствие, маршрут, результаты..."/></label>
        </div>
        <div className="sport-modal-actions"><button className="secondary-button" onClick={()=>setModal(false)}>Отмена</button><button className="primary-button" onClick={saveWorkout}><Save size={15}/> Сохранить</button></div>
      </section>
    </div>}
  </div>;
}

function WorkoutRow({item,onEdit,onDelete}:{item:SportWorkout;onEdit:(x:SportWorkout)=>void;onDelete:(id:string)=>void}) {
  return <div className="sport-workout-row">
    <div className="sport-workout-icon">{item.activityTypeId==="cycling"?"🚴":item.activityTypeId==="running"?"🏃":item.activityTypeId==="rowing"?"🚣":"🏅"}</div>
    <div className="sport-workout-main"><b>{item.title||item.activityTypeTitle}</b><span>{item.activityTypeTitle} · {item.workoutTypeTitle}</span><small>{fmtDate(item.date)}{item.notes?` · ${item.notes}`:""}</small></div>
    <div className="sport-workout-values"><b>{fmtDuration(item.duration)}</b>{item.distance>0&&<span>{item.distance.toFixed(2)} км</span>}</div>
    <div className="sport-row-actions"><button className="icon-quiet" title="Изменить" onClick={()=>onEdit(item)}><Pencil size={15}/></button><button className="icon-quiet danger" title="Удалить" onClick={()=>onDelete(item.id)}><Trash2 size={15}/></button></div>
  </div>;
}
