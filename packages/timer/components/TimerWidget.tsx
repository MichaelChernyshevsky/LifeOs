import { useEffect, useMemo, useState } from "react";
import { getTimerSessions } from "../services/timerStorage";
type Props = { widgetId?: string };
export default function TimerWidget({ widgetId = "timer.total-focus" }: Props) {
  const [revision, setRevision] = useState(0);
  useEffect(() => { const update=()=>setRevision(value=>value+1); window.addEventListener("lifeos:timer-updated",update); window.addEventListener("storage",update); window.addEventListener("focus",update); return()=>{window.removeEventListener("lifeos:timer-updated",update);window.removeEventListener("storage",update);window.removeEventListener("focus",update);}; }, []);
  const stats = useMemo(() => {
    const completed=getTimerSessions().filter(item=>item.status==="completed");
    const start=new Date();start.setHours(0,0,0,0);const today=completed.filter(item=>new Date(item.finishedAt).getTime()>=start.getTime());
    const source=widgetId==="timer.focus-today"?today:completed;
    return { seconds:source.reduce((sum,item)=>sum+item.actualDuration,0), count:today.length };
  },[revision,widgetId]);
  const h=Math.floor(stats.seconds/3600),m=Math.floor((stats.seconds%3600)/60);
  const value=widgetId==="timer.sessions-today"?String(stats.count):`${h} ч ${m} мин`;
  const title=widgetId==="timer.sessions-today"?"Сессий сегодня":widgetId==="timer.focus-today"?"Время фокуса сегодня":"Всего времени фокуса";
  return <div className="dashboard-widget timer-widget"><div className="widget-title">{title}</div><div className="widget-value">{value}</div><div className="widget-description">По завершённым занятиям</div></div>;
}
