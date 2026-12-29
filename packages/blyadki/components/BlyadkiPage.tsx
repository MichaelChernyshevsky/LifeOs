import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Heart, Beer, Grid3X3, Pencil, Trash2, X, Save, ArrowUpRight } from "lucide-react";
import { getData, saveData, type BlyadkiData, type PartnerPeriod, type PartyRecord } from "../data";
import "./blyadki.css";

type Tab = "overview" | "partners" | "parties" | "statistics";
const MONTHS = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const uid = () => crypto.randomUUID();
const today = () => new Date().toISOString().slice(0, 10);
const dateLabel = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });

export default function BlyadkiPage() {
  const [data, setData] = useState<BlyadkiData>(getData);
  const [tab, setTab] = useState<Tab>("overview");
  const [partnerModal, setPartnerModal] = useState(false);
  const [partyModal, setPartyModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState<PartnerPeriod | null>(null);
  const [editingParty, setEditingParty] = useState<PartyRecord | null>(null);
  const [partnerForm, setPartnerForm] = useState({ month: String(new Date().getMonth() + 1), year: String(new Date().getFullYear()), count: "1", note: "" });
  const [partyForm, setPartyForm] = useState({ date: today(), note: "" });
  const persist = (next: BlyadkiData) => { saveData(next); setData(next); };

  const totalPartners = data.partners.reduce((sum, item) => sum + item.count, 0);
  const totalParties = data.parties.length;
  const periods = data.partners.length;
  const average = periods ? totalPartners / periods : 0;
  const partnersByYear = Object.entries(data.partners.reduce<Record<string, number>>((acc,item)=>{acc[item.year]=(acc[item.year]||0)+item.count;return acc;},{})).sort(([a],[b])=>Number(a)-Number(b));
  const partiesByYear = Object.entries(data.parties.reduce<Record<string, number>>((acc,item)=>{const year=item.date.slice(0,4);acc[year]=(acc[year]||0)+1;return acc;},{})).sort(([a],[b])=>Number(a)-Number(b));
  const maxPartnersByYear = Math.max(1,...partnersByYear.map(([,value])=>value));
  const maxPartiesByYear = Math.max(1,...partiesByYear.map(([,value])=>value));
  const recentPartners = useMemo(() => [...data.partners].sort((a,b) => b.year-a.year || b.month-a.month).slice(0, 6), [data.partners]);
  const recentParties = useMemo(() => [...data.parties].sort((a,b) => b.date.localeCompare(a.date)).slice(0, 6), [data.parties]);

  const openPartner = (item?: PartnerPeriod) => {
    setEditingPartner(item || null);
    setPartnerForm(item ? { month: String(item.month), year: String(item.year), count: String(item.count), note: item.note } : { month: String(new Date().getMonth()+1), year: String(new Date().getFullYear()), count: "1", note: "" });
    setPartnerModal(true);
  };
  const savePartner = (event: FormEvent) => {
    event.preventDefault();
    const month = Number(partnerForm.month), year = Number(partnerForm.year), count = Number(partnerForm.count);
    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 1900 || !Number.isFinite(count) || count < 0) return;
    const now = Date.now();
    const item: PartnerPeriod = { id: editingPartner?.id || uid(), month, year, count: Math.trunc(count), note: partnerForm.note.trim(), createdAt: editingPartner?.createdAt || now, updatedAt: now };
    const exists = data.partners.some(x => x.id !== item.id && x.month === month && x.year === year);
    if (exists) { window.alert("Для этого месяца и года запись уже существует. Отредактируй её."); return; }
    persist({ ...data, partners: editingPartner ? data.partners.map(x => x.id === item.id ? item : x) : [...data.partners, item] });
    setPartnerModal(false);
  };
  const deletePartner = (id: string) => { if (window.confirm("Удалить запись о партнёрах?")) persist({ ...data, partners: data.partners.filter(x => x.id !== id) }); };

  const openParty = (item?: PartyRecord) => {
    setEditingParty(item || null); setPartyForm(item ? { date: item.date, note: item.note } : { date: today(), note: "" }); setPartyModal(true);
  };
  const saveParty = (event: FormEvent) => {
    event.preventDefault(); if (!partyForm.date) return;
    const now = Date.now();
    const item: PartyRecord = { id: editingParty?.id || uid(), date: partyForm.date, note: partyForm.note.trim(), createdAt: editingParty?.createdAt || now, updatedAt: now };
    persist({ ...data, parties: editingParty ? data.parties.map(x => x.id === item.id ? item : x) : [...data.parties, item] });
    setPartyModal(false);
  };
  const deleteParty = (id: string) => { if (window.confirm("Удалить эту дату?")) persist({ ...data, parties: data.parties.filter(x => x.id !== id) }); };

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "overview", label: "Обзор" }, { id: "partners", label: "Партнёры", count: data.partners.length },
    { id: "parties", label: "Пьянки", count: data.parties.length }, { id: "statistics", label: "Статистика" }
  ];
  return <div className="blyadki-module">
    <header className="blyadki-header">
      <h1>Блядки</h1>
      <p>Учёт партнёров по месяцам и годам, а также статистика пьянок.</p>
    </header>
    <div className="blyadki-tabs">{tabs.map(item => <button key={item.id} className={`blyadki-tab ${tab===item.id ? "active" : ""}`} onClick={() => setTab(item.id)}>{item.label}{item.count !== undefined && <span className="blyadki-tab-count">{item.count}</span>}</button>)}</div>
    <div className="blyadki-body">
      {tab === "overview" && <>
        <div className="blyadki-metrics">
          <Metric icon={<Heart size={22}/>} tone="green" label="ВСЕГО ПАРТНЁРОВ" value={totalPartners} caption="Учёт по месяцам и годам" />
          <Metric icon={<Beer size={22}/>} tone="blue" label="ПЬЯНОК" value={totalParties} caption="Зафиксированных дат" />
          <Metric icon={<Grid3X3 size={22}/>} tone="purple" label="МЕСЯЦЕВ С ЗАПИСЯМИ" value={periods} caption="Периодов учёта" />
          <Metric icon={<ArrowUpRight size={22}/>} tone="orange" label="СРЕДНЕЕ ЗА ПЕРИОД" value={average.toFixed(1)} caption="Партнёров в месяц" />
        </div>
        <div className="blyadki-overview-grid">
          <section className="blyadki-panel"><PanelHeading title="Партнёры по месяцам" action="Вся история" onClick={() => setTab("partners")}/>{recentPartners.length ? <PartnerList items={recentPartners} onEdit={openPartner} onDelete={deletePartner}/> : <Empty text="Пока нет записей о партнёрах."/>}</section>
          <section className="blyadki-panel"><PanelHeading title="Последние пьянки" action="Вся история" onClick={() => setTab("parties")}/>{recentParties.length ? <PartyList items={recentParties} onEdit={openParty} onDelete={deleteParty}/> : <Empty text="Записей пока нет."/>}</section>
        </div>
      </>}
      {tab === "partners" && <section className="blyadki-panel"><PanelHeading title="Партнёры" action="＋ Добавить запись" onClick={() => openPartner()}/>{data.partners.length ? <PartnerList items={[...data.partners].sort((a,b)=>b.year-a.year || b.month-a.month)} onEdit={openPartner} onDelete={deletePartner}/> : <Empty text="Добавь первую запись по месяцу и году."/>}</section>}
      {tab === "parties" && <section className="blyadki-panel"><PanelHeading title="Пьянки" action="＋ Добавить дату" onClick={() => openParty()}/>{data.parties.length ? <PartyList items={[...data.parties].sort((a,b)=>b.date.localeCompare(a.date))} onEdit={openParty} onDelete={deleteParty}/> : <Empty text="Добавь дату первой пьянки."/>}</section>}
      {tab === "statistics" && <div className="blyadki-stat-grid"><section className="blyadki-panel"><PanelHeading title="Партнёры по годам"/>{partnersByYear.map(([year,count]) => <div className="blyadki-chart-row" key={year}><div><span>{year}</span><strong>{count}</strong></div><i><b style={{width:`${count/maxPartnersByYear*100}%`}}/></i></div>)}{!data.partners.length && <Empty text="Статистика появится после первых записей."/>}</section><section className="blyadki-panel"><PanelHeading title="Пьянки по годам"/>{partiesByYear.map(([year,count]) => <div className="blyadki-chart-row" key={year}><div><span>{year}</span><strong>{count}</strong></div><i><b style={{width:`${count/maxPartiesByYear*100}%`}}/></i></div>)}{!data.parties.length && <Empty text="Статистика появится после первых записей."/>}</section></div>}
    </div>
    {partnerModal && <Modal title={editingPartner ? "Изменить запись" : "Новая запись о партнёрах"} onClose={() => setPartnerModal(false)}><form onSubmit={savePartner}><label>Месяц<select value={partnerForm.month} onChange={e=>setPartnerForm({...partnerForm,month:e.target.value})}>{MONTHS.map((m,i)=><option key={m} value={i+1}>{m}</option>)}</select></label><label>Год<input type="number" min="1900" max="2200" value={partnerForm.year} onChange={e=>setPartnerForm({...partnerForm,year:e.target.value})} required/></label><label>Количество партнёров<input type="number" min="0" step="1" value={partnerForm.count} onChange={e=>setPartnerForm({...partnerForm,count:e.target.value})} required/></label><label>Заметка<textarea value={partnerForm.note} onChange={e=>setPartnerForm({...partnerForm,note:e.target.value})} placeholder="Необязательно"/></label><ModalActions onCancel={()=>setPartnerModal(false)}/></form></Modal>}
    {partyModal && <Modal title={editingParty ? "Изменить дату" : "Новая пьянка"} onClose={() => setPartyModal(false)}><form onSubmit={saveParty}><label>Дата<input type="date" value={partyForm.date} onChange={e=>setPartyForm({...partyForm,date:e.target.value})} required/></label><label>Заметка<textarea value={partyForm.note} onChange={e=>setPartyForm({...partyForm,note:e.target.value})} placeholder="Необязательно"/></label><ModalActions onCancel={()=>setPartyModal(false)}/></form></Modal>}
  </div>;
}

function Metric({icon,tone,label,value,caption}:{icon:ReactNode;tone:string;label:string;value:string|number;caption:string}) { return <article className="blyadki-metric"><span className={`blyadki-metric-icon ${tone}`}>{icon}</span><span className="blyadki-overline">{label}</span><strong className="blyadki-metric-value">{value}</strong><small>{caption}</small></article>; }
function PanelHeading({title,action,onClick}:{title:string;action?:string;onClick?:()=>void}) { return <div className="blyadki-panel-heading"><h2>{title}</h2>{action && <button onClick={onClick}>{action}</button>}</div>; }
function Empty({text}:{text:string}) { return <div className="blyadki-empty">{text}</div>; }
function PartnerList({items,onEdit,onDelete}:{items:PartnerPeriod[];onEdit:(x:PartnerPeriod)=>void;onDelete:(id:string)=>void}) { return <div className="blyadki-record-list">{items.map(item=><article className="blyadki-record" key={item.id}><span className="blyadki-record-icon partner">♥</span><div className="blyadki-record-main"><strong>{MONTHS[item.month-1]} {item.year}</strong><small>{item.note || "Партнёры за период"}</small></div><b>{item.count}</b><button aria-label="Изменить" onClick={()=>onEdit(item)}><Pencil size={16}/></button><button aria-label="Удалить" onClick={()=>onDelete(item.id)}><Trash2 size={16}/></button></article>)}</div>; }
function PartyList({items,onEdit,onDelete}:{items:PartyRecord[];onEdit:(x:PartyRecord)=>void;onDelete:(id:string)=>void}) { return <div className="blyadki-record-list">{items.map(item=><article className="blyadki-record" key={item.id}><span className="blyadki-record-icon party">🍻</span><div className="blyadki-record-main"><strong>{dateLabel(item.date)}</strong><small>{item.note || "Зафиксированная дата"}</small></div><button aria-label="Изменить" onClick={()=>onEdit(item)}><Pencil size={16}/></button><button aria-label="Удалить" onClick={()=>onDelete(item.id)}><Trash2 size={16}/></button></article>)}</div>; }
function Modal({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}) { return <div className="blyadki-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="blyadki-modal"><div className="blyadki-modal-heading"><h2>{title}</h2><button type="button" onClick={onClose}><X size={18}/></button></div>{children}</div></div>; }
function ModalActions({onCancel}:{onCancel:()=>void}) { return <div className="blyadki-modal-actions"><button type="button" className="secondary" onClick={onCancel}>Отмена</button><button type="submit" className="primary"><Save size={16}/> Сохранить</button></div>; }
