"use client";

import {useEffect,useState} from "react";

export default function RoomScanPairPage(){
  const [nativeLink,setNativeLink]=useState("");
  const [code,setCode]=useState("");

  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    const link=params.get("link")||"";
    const pairCode=params.get("code")||"";
    setNativeLink(link);
    setCode(pairCode);
  },[]);

  return <main className="roomscan-pair-page">
    <section className="roomscan-pair-card">
      <div className="roomscan-pair-icon">⌁</div>
      <span>KASSENSPIEL</span>
      <h1>Echter Restaurant-Raumscan</h1>
      <p>Öffne die RoomScan-App auf diesem LiDAR-iPhone/iPad. Danach filmst du den Raum einmal vollständig. Der gemessene Grundriss wird automatisch an die Kasse übertragen.</p>
      {code&&<div className="roomscan-pair-code"><small>PAIRING</small><strong>{code}</strong></div>}
      {nativeLink?<a className="roomscan-open-app" href={nativeLink}>RoomScan-App öffnen</a>:<div className="roomscan-pair-wait">Pairing-Link wird geladen …</div>}
      <small className="roomscan-pair-hint">Benötigt ein iPhone/iPad mit LiDAR und installierter KassenSpiel RoomScan-App.</small>
    </section>
    <style jsx>{`
      .roomscan-pair-page{min-height:100vh;display:grid;place-items:center;background:#eef4f3;padding:22px;font-family:Arial,sans-serif;color:#173b4f}
      .roomscan-pair-card{width:min(520px,100%);background:#fff;border-radius:26px;padding:28px;box-shadow:0 24px 70px rgba(20,47,63,.18);text-align:center}
      .roomscan-pair-icon{width:72px;height:72px;border-radius:22px;background:#17775b;color:#fff;display:grid;place-items:center;font-size:42px;margin:0 auto 15px}
      .roomscan-pair-card>span{font-size:11px;font-weight:900;letter-spacing:.14em;color:#6b8190}.roomscan-pair-card h1{font-size:29px;margin:7px 0 10px}.roomscan-pair-card p{color:#718391;line-height:1.55}
      .roomscan-pair-code{margin:18px 0;padding:13px;border-radius:14px;background:#eff8f4}.roomscan-pair-code small{display:block;color:#6e857b;font-weight:900;letter-spacing:.12em}.roomscan-pair-code strong{font-size:34px;letter-spacing:.14em}
      .roomscan-open-app{display:block;margin-top:16px;padding:15px 18px;border-radius:13px;background:#17775b;color:#fff;text-decoration:none;font-weight:900;font-size:17px}
      .roomscan-pair-wait{padding:15px;color:#718391}.roomscan-pair-hint{display:block;margin-top:13px;color:#8998a2;line-height:1.4}
    `}</style>
  </main>;
}
