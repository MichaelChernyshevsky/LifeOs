import { useEffect, useState } from "react";
import { getData } from "../data";

type Props = { widgetId?: string };
const formatDuration = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h ? `${h} ч ${m} мин` : `${m} мин`;
};
export default function SportWidget({ widgetId = "sport.workouts-week" }: Props) {
  const [data, setData] = useState(getData);
  useEffect(() => {
    const update = () => setData(getData());
    update();
    window.addEventListener("lifeos:sport-updated", update);
    window.addEventListener("focus", update);
    return () => {
      window.removeEventListener("lifeos:sport-updated", update);
      window.removeEventListener("focus", update);
    };
  }, []);
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);
  const week = data.workouts.filter(x => x.date >= weekStart.getTime() && x.date <= now.getTime());
  const distance = data.workouts.reduce((s, x) => s + x.distance, 0);
  const duration = data.workouts.reduce((s, x) => s + x.duration, 0);
  const value = widgetId === "sport.distance-total" ? `${distance.toFixed(1)} км`
    : widgetId === "sport.duration-total" ? formatDuration(duration) : String(week.length);
  const title = widgetId === "sport.distance-total" ? "Общая дистанция"
    : widgetId === "sport.duration-total" ? "Время тренировок" : "Тренировок за 7 дней";
  return <div className="sport-widget-content">
    <div className="sport-widget-title">{title}</div>
    <div className="sport-widget-value">{value}</div>
    <div className="sport-widget-description">По сохранённым тренировкам</div>
  </div>;
}
