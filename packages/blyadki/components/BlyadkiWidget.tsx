import { useMemo, useState, useEffect } from "react";
import { getData } from "../data";
import "./blyadki.css";
export default function BlyadkiWidget() {
  const [revision,setRevision]=useState(0);
  useEffect(()=>{const update=()=>setRevision(x=>x+1);window.addEventListener("lifeos:blyadki-updated",update);window.addEventListener("focus",update);return()=>{window.removeEventListener("lifeos:blyadki-updated",update);window.removeEventListener("focus",update);};},[]);
  const data=useMemo(getData,[revision]);
  const totals = useMemo(() => ({ partners: data.partners.reduce((sum, item) => sum + item.count, 0), parties: data.parties.length }), [data]);
  return <div className="blyadki-widget"><div><span className="blyadki-widget-label">ПАРТНЁРОВ</span><strong>{totals.partners}</strong></div><div><span className="blyadki-widget-label">ПЬЯНОК</span><strong>{totals.parties}</strong></div></div>;
}
