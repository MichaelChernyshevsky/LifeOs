import { useEffect,useState } from "react";
import { getPages, savePage, type NotionPage } from "../data";
type Props={widgetId?:string};
export default function NotionWidget({widgetId="notion.pages-count"}:Props){
  const [pages,setPages]=useState<NotionPage[]>([]);const [note,setNote]=useState("");
  const refresh=()=>getPages().then(value=>{setPages(value.filter(page=>page.kind!=="folder"));const recent=value.filter(page=>page.kind!=="folder").slice().sort((a,b)=>b.updatedAt-a.updatedAt)[0];if(recent)setNote(recent.content||"");});
  useEffect(()=>{void refresh();window.addEventListener("lifeos:notion-updated",refresh);return()=>window.removeEventListener("lifeos:notion-updated",refresh);},[]);
  if(widgetId==="notion.quick-note")return <div className="notion-quick-note"><div className="overline">NOTION · БЫСТРАЯ ЗАПИСЬ</div><textarea value={note} onChange={event=>setNote(event.target.value)} placeholder="Запишите мысль…"/><button onClick={async()=>{const now=Date.now();const existing=pages.filter(page=>page.kind!=="folder").slice().sort((a,b)=>b.updatedAt-a.updatedAt)[0];await savePage(existing?{...existing,content:note,updatedAt:now}:{id:crypto.randomUUID(),parentId:null,title:"Быстрая заметка",icon:"📝",content:note,position:pages.length,createdAt:now,updatedAt:now,favorite:false});}}>Сохранить</button></div>;
  return <div className="notion-widget"><strong>{pages.filter(page=>page.kind!=="folder").length}</strong><span>Страниц создано</span></div>;
}
