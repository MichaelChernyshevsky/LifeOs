import { useEffect, useState } from "react";
import "./transport.css";
import { currentMileage, getData, nextService, UPDATED_EVENT } from "../data";
export function TransportWidget({widgetId}:{widgetId?:string}){const [revision,setRevision]=useState(0);useEffect(()=>{const update=()=>setRevision(v=>v+1);window.addEventListener(UPDATED_EVENT,update);return()=>window.removeEventListener(UPDATED_EVENT,update);},[]);const data=getData();void revision;const due=data.vehicles.filter(v=>nextService(v)!==null&&currentMileage(v)>=Number(nextService(v)));const title=widgetId?.endsWith("service")?"Обслуживание":"Мой транспорт";const value=widgetId?.endsWith("service")?due.length:data.vehicles.length;return <div className="transport-widget"><span>{title}</span><b>{value}</b><small>{widgetId?.endsWith("service")?"Требует внимания":"Транспортных средств"}</small></div>}
export default TransportWidget;
