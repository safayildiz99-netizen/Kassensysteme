"use client";

import { useEffect, useState } from "react";

type CustomerDisplayItem={id:string;name:string;quantity:number;unit:string;unitPrice:number;total:number};
type CustomerDisplayPayload={status:"idle"|"shopping"|"payment"|"paid";storeName:string;storeType:string;logo:string;items:CustomerDisplayItem[];total:number;payment:"Bar"|"Karte"|null;given?:number;change?:number;receiptNumber?:string;updatedAt:number};

const KEY="kassenspiel-v16-customer-display";
const CHANNEL="kassenspiel-v16-customer-display-live";
const money=(value:number)=>value.toLocaleString("de-DE",{style:"currency",currency:"EUR"});
const empty:CustomerDisplayPayload={status:"idle",storeName:"Kassenspiel",storeType:"",logo:"",items:[],total:0,payment:null,updatedAt:0};

export default function CustomerDisplayPage(){
  const [data,setData]=useState<CustomerDisplayPayload>(empty);
  const [clock,setClock]=useState("");

  useEffect(()=>{
    const read=()=>{try{const raw=localStorage.getItem(KEY);if(raw)setData(JSON.parse(raw))}catch{}};
    read();
    const onStorage=(event:StorageEvent)=>{if(event.key===KEY&&event.newValue){try{setData(JSON.parse(event.newValue))}catch{}}};
    window.addEventListener("storage",onStorage);
    let channel:BroadcastChannel|null=null;
    try{channel=new BroadcastChannel(CHANNEL);channel.onmessage=event=>setData(event.data)}catch{}
    const tick=()=>setClock(new Date().toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}));
    tick();const timer=window.setInterval(tick,1000);
    return()=>{window.removeEventListener("storage",onStorage);channel?.close();window.clearInterval(timer)};
  },[]);

  const isCash=data.payment==="Bar";
  const showCash=isCash&&(data.status==="payment"||data.status==="paid");
  const given=Number(data.given||0);
  const change=Number(data.change||0);

  return <main className="customer-display-page">
    <header className="customer-display-header">
      <div className="customer-display-brand">
        {data.logo?<img src={data.logo} alt="Logo"/>:<div className="customer-display-mark"><span/><span/><span/></div>}
        <div><strong>{data.storeName||"Kassenspiel"}</strong><small>{data.storeType||"Kundenanzeige"}</small></div>
      </div>
      <div className="customer-display-clock">{clock}</div>
      <button className="customer-fullscreen" onClick={()=>document.documentElement.requestFullscreen?.()}>⛶ Vollbild</button>
    </header>

    {data.status==="idle"?<section className="customer-welcome">
      <div className="customer-welcome-icon">✓</div>
      <h1>Willkommen!</h1>
      <p>Wir freuen uns auf Ihren Einkauf.</p>
    </section>:<div className="customer-display-content">
      <section className="customer-items-panel">
        <div className="customer-panel-title"><span>{data.status==="paid"?"Ihr Einkauf":"Aktueller Einkauf"}</span><b>{data.items.reduce((sum,item)=>sum+Math.max(0,item.quantity),0)} Artikel</b></div>
        <div className="customer-items-list">
          {data.items.map(item=><article key={item.id}>
            <div className="customer-item-qty">{item.quantity}×</div>
            <div className="customer-item-info"><strong>{item.name}</strong><small>{money(item.unitPrice)}{item.unit?" · "+item.unit:""}</small></div>
            <div className="customer-item-total">{money(item.total)}</div>
          </article>)}
        </div>
      </section>

      <aside className={"customer-total-panel "+data.status}>
        {data.status==="paid"&&<div className="customer-paid-badge"><span>✓</span><strong>Vielen Dank!</strong><small>{data.receiptNumber?"Bon "+data.receiptNumber:"Zahlung abgeschlossen"}</small></div>}
        {data.status==="payment"&&<div className="customer-payment-badge"><span>{data.payment==="Karte"?"▣":"€"}</span><strong>{data.payment==="Karte"?"Kartenzahlung":"Barzahlung"}</strong></div>}
        <div className="customer-total-main"><small>{data.status==="paid"?"Bezahlt":"Zu zahlen"}</small><strong>{money(data.total)}</strong></div>
        {showCash&&<div className="customer-cash-grid">
          <div><small>Gegeben</small><strong>{money(given)}</strong></div>
          <div className="change"><small>Rückgeld</small><strong>{money(change)}</strong></div>
        </div>}
        {data.status==="shopping"&&<p className="customer-scan-message">Ihre Artikel werden live angezeigt.</p>}
        {data.status==="paid"&&<p className="customer-thanks">Vielen Dank für Ihren Einkauf.</p>}
      </aside>
    </div>}
  </main>;
}
