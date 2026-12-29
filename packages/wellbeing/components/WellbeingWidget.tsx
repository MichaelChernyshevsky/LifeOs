
import { useEffect,useState } from "react";
import { getWellbeingData,WELLBEING_UPDATED_EVENT,today } from "../services/wellbeingStorage";
export function WellbeingWidget({widgetId}:{widgetId:string}){
 const [,setRevision]=useState(0);
 useEffect(()=>{const fn=()=>setRevision(x=>x+1);window.addEventListener(WELLBEING_UPDATED_EVENT,fn);return()=>window.removeEventListener(WELLBEING_UPDATED_EVENT,fn);},[]);
 const d=getWellbeingData(),water=d.water.filter(x=>x.date===today()).reduce((s,x)=>s+x.amount,0),sleep=[...d.sleep].sort((a,b)=>b.date.localeCompare(a.date))[0],weight=[...d.weight].sort((a,b)=>b.date.localeCompare(a.date))[0];
 const [label,value,detail]=widgetId==="wellbeing.water"?["Вода за сегодня",`${(water/1000).toFixed(2)} л`,`${water} / ${d.settings.waterGoal} мл`]:widgetId==="wellbeing.sleep"?["Последний сон",sleep?`${Math.floor(sleep.durationMinutes/60)} ч ${sleep.durationMinutes%60} мин`:"—",sleep?sleep.date:"Добавьте запись сна"]:widgetId==="wellbeing.weight"?["Последний вес",weight?`${weight.weight} ${d.settings.weightUnit}`:"—",weight?weight.date:"Добавьте измерение"]:["Самочувствие",`${water} мл воды`,`${d.sleep.length} записей сна · ${d.weight.length} измерений веса`];
 return <div className="wellbeing-widget"><span>{label}</span><strong>{value}</strong><small>{detail}</small>{widgetId==="wellbeing.water"&&<div className="wellbeing-progress"><i style={{width:`${Math.min(100,water/Math.max(1,d.settings.waterGoal)*100)}%`}}/></div>}</div>;
}
