import { useEffect, useState } from "react";
import { Activity, CalendarCheck, CheckCircle2, ClipboardList, Flame, FolderKanban, ListTodo, type LucideIcon } from "lucide-react";
import { getTasksData } from "../../../../packages/tasks/data";
const todayKey = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
export default function BuiltinDashboardWidget({ widgetId }: { widgetId: string }) {
  const [data,setData]=useState(getTasksData);
  useEffect(()=>{const update=()=>setData(getTasksData());window.addEventListener("lifeos:tasks-updated",update);return()=>window.removeEventListener("lifeos:tasks-updated",update);},[]);
  const today=todayKey(); const active=data.tasks.filter(t=>t.status!=="completed");
  const due=active.filter(t=>(t.scheduledDate&&t.scheduledDate<=today)||(!t.scheduledDate&&t.deadline&&t.deadline<=today)).length;
  const completed=data.tasks.filter(t=>!t.habit&&t.completedAt&&Date.now()-t.completedAt<7*86400000).length;
  const habits=data.tasks.filter(t=>t.habit); const habitsDone=habits.filter(t=>(t.habitCompletedDates||[]).includes(today)).length;
  const projects=data.projects.filter(p=>!p.completedAt).length; const overdue=active.filter(t=>t.deadline&&t.deadline<today).length;
  const config:Record<string,{title:string;value:string|number;detail:string;Icon:LucideIcon}>={
    "lifeos.welcome":{title:"LifeOS",value:"Ваше пространство",detail:"Задачи, привычки и проекты в одном месте",Icon:Activity},
    "lifeos.tasks-due":{title:"Задачи на сегодня",value:due,detail:"Осталось выполнить",Icon:ListTodo},
    "lifeos.tasks-completed-week":{title:"Выполнено за неделю",value:completed,detail:"За последние 7 дней",Icon:CheckCircle2},
    "lifeos.habits-today":{title:"Привычки сегодня",value:`${habitsDone}/${habits.length}`,detail:"Выполнено за сегодня",Icon:Flame},
    "lifeos.projects-active":{title:"Активные проекты",value:projects,detail:"Проектов в работе",Icon:FolderKanban},
    "lifeos.tasks-overdue":{title:"Просроченные задачи",value:overdue,detail:"Требуют внимания",Icon:ClipboardList},
    "lifeos.tasks-total":{title:"Всего задач",value:data.tasks.length,detail:"Включая завершённые",Icon:CalendarCheck},
  };
  const item=config[widgetId]||{title:"Сегодня",value:new Date().toLocaleDateString("ru-RU",{day:"numeric",month:"long"}),detail:"Ваш день начинается здесь",Icon:Activity};
  const Icon=item.Icon; return <div className="lifeos-builtin-widget lifeos-stats-widget"><div><Icon size={19}/><span>{item.title}</span></div><strong>{item.value}</strong><small>{item.detail}</small></div>;
}
