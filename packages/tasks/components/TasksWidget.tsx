import { useEffect, useState } from "react";
import { getTasksData } from "../data";
export default function TasksWidget({ widgetId = "tasks.today-count" }: { widgetId?: string }) {
  const [data, setData] = useState(getTasksData);
  useEffect(() => { const update = () => setData(getTasksData()); window.addEventListener("lifeos:tasks-updated", update); return () => window.removeEventListener("lifeos:tasks-updated", update); }, []);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  const todayCount = data.tasks.filter(task => task.status !== "completed" && ((task.scheduledDate && task.scheduledDate <= today) || (!task.scheduledDate && task.deadline && task.deadline <= today))).length;
  const anytimeCount = data.tasks.filter(task => task.status === "anytime" && !task.scheduledDate && !task.deadline).length;
  const habits = data.tasks.filter(task => task.habit === true);
  const habitsDone = habits.filter(task => (task.habitCompletedDates || []).includes(today)).length;
  const value = widgetId === "tasks.anytime-count" ? anytimeCount : todayCount;
  if (widgetId === "tasks.habits-summary") return <div className="tasks-widget"><span>Привычки сегодня</span><strong>{habitsDone}/{habits.length}</strong><small>выполнено за день</small></div>;
  return <div className="tasks-widget"><span>{widgetId === "tasks.anytime-count" ? "Когда-нибудь" : "Сегодня"}</span><strong>{value}</strong><small>{value === 1 ? "задача" : value > 1 && value < 5 ? "задачи" : "задач"}</small></div>;
}
