"use client";

import {useEffect,useMemo,useState} from "react";
import {useParams} from "next/navigation";

const API="https://uadlijkvzghxkwqgovmd.supabase.co/functions/v1/kassenspiel-public-receipt";
const KEY="sb_publishable_NR3a_qXX01JWHXDpXn1ftw_AD45VMze";
const money=(value:number)=>new Intl.NumberFormat("de-DE",{style:"currency",currency:"EUR"}).format(Number(value)||0);

type PublicReceiptItem={id:number;name:string;price:number;quantity:number;unit?:string;category?:string};
type PublicReceipt={id:string;number:string;kind:"sale"|"return";storeType:string;date:string;items:PublicReceiptItem[];total:number;tax:number;payment:string;given?:number|null;change?:number|null;note?:string;originalNumber?:string};

export default function PublicReceiptPage(){
  const params=useParams<{token:string}>();
  const token=useMemo(()=>String(params?.token||""),[params]);
  const [receipt,setReceipt]=useState<PublicReceipt|null>(null);
  const [storeName,setStoreName]=useState("Kassenspiel");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");

  useEffect(()=>{
    if(!token)return;
    let cancelled=false;
    const load=async()=>{
      try{
        setLoading(true);setError("");
        const response=await fetch(API,{
          method:"POST",
          headers:{"content-type":"application/json","apikey":KEY,"authorization":`Bearer ${KEY}`},
          body:JSON.stringify({action:"get",token}),
          cache:"no-store"
        });
        const result=await response.json().catch(()=>({}));
        if(!response.ok||result?.ok===false)throw new Error(result?.error||"Bon nicht gefunden.");
        if(cancelled)return;
        setReceipt(result.receipt as PublicReceipt);
        setStoreName(String(result.storeName||result.receipt?.storeType||"Kassenspiel"));
      }catch(err){
        if(!cancelled)setError(err instanceof Error?err.message:"Bon konnte nicht geladen werden.");
      }finally{if(!cancelled)setLoading(false)}
    };
    void load();
    return()=>{cancelled=true};
  },[token]);

  if(loading)return <main className="public-receipt-page"><section className="public-receipt-loading"><span>▤</span><strong>Digitaler Bon wird geladen …</strong></section></main>;
  if(error||!receipt)return <main className="public-receipt-page"><section className="public-receipt-error"><span>!</span><h1>Bon nicht verfügbar</h1><p>{error||"Dieser digitale Bon wurde nicht gefunden."}</p></section></main>;

  return <main className="public-receipt-page">
    <article className="public-receipt-paper">
      <header>
        <div className="public-receipt-brand">▥</div>
        <h1>{storeName}</h1>
        <p>{receipt.kind==="return"?"DIGITALER RÜCKGABEBON":"DIGITALER KASSENBON"}</p>
      </header>

      <div className="public-receipt-meta">
        <span>{receipt.date}</span>
        <span>Bon {receipt.number}</span>
      </div>

      <div className="public-receipt-rule"/>

      <div className="public-receipt-items">
        {receipt.items.map((item,index)=><div key={`${item.id}-${index}`} className="public-receipt-item">
          <div><strong>{item.quantity} × {item.name}</strong><small>{money(item.price)}{item.unit?` / ${item.unit}`:""}</small></div>
          <b>{money(item.price*item.quantity)}</b>
        </div>)}
      </div>

      <div className="public-receipt-rule"/>

      <div className="public-receipt-totals">
        <div className="main"><span>SUMME</span><strong>{money(receipt.total)}</strong></div>
        <div><span>Enthaltene MwSt. 19 %</span><span>{money(receipt.tax)}</span></div>
        <div><span>Zahlung</span><span>{receipt.payment}</span></div>
        {receipt.payment==="Bar"&&<>
          <div><span>Gegeben</span><span>{money(Number(receipt.given||0))}</span></div>
          <div className="change"><span>Rückgeld</span><strong>{money(Number(receipt.change||0))}</strong></div>
        </>}
        {receipt.originalNumber&&<div><span>Originalbon</span><span>{receipt.originalNumber}</span></div>}
      </div>

      {receipt.note&&<><div className="public-receipt-rule"/><p className="public-receipt-note">{receipt.note}</p></>}

      <div className="public-receipt-rule"/>
      <footer>
        <strong>{receipt.kind==="return"?"Rückgabe erfolgreich verbucht.":"Vielen Dank für Ihren Einkauf!"}</strong>
        <small>Digitaler Bon · {storeName}</small>
      </footer>
    </article>

    <button className="public-receipt-print" onClick={()=>window.print()}>▤ Bon drucken / als PDF speichern</button>
    <p className="public-receipt-privacy">Dieser Link zeigt ausschließlich diesen Kassenbon.</p>
  </main>;
}
