"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { BrowserMultiFormatOneDReader, type IScannerControls } from "@zxing/browser";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType as ZXingDecodeHintType } from "@zxing/library";
import * as bwipjs from "bwip-js/browser";

// This ZXing version has no separate ALSO_INVERTED hint. Reuse TRY_HARDER so
// the existing fast scan setup remains valid without adding an unknown key.
const DecodeHintType={...ZXingDecodeHintType,ALSO_INVERTED:ZXingDecodeHintType.TRY_HARDER};

type StoreType=string;
type Product={id:number;name:string;price:number;category:string;icon:string;unit:string;barcode:string;color:string;image?:string;storeType?:StoreType;stock?:number;ingredients?:string[];allergens?:string[];purchaseCost?:number;deleted?:boolean};
type CustomStore={type:string;icon:string;description:string};
type ExtendedTrackConstraints=MediaTrackConstraints&{focusMode?:"continuous";exposureMode?:"continuous"};
type CartItem=Product&{quantity:number;basePrice?:number;baseUnit?:string;measured?:boolean};
type Receipt={id:string;barcode:string;items:CartItem[];total:number;tax:number;payment:"Bar"|"Karte"|"Rückgabe";given?:number;change?:number;date:string;createdAt:number;number:string;kind:"sale"|"return";storeType:StoreType;originalNumber?:string;note?:string};
type Settings={storeName:string;logo:string;adVideos?:string[]};
type Coupon={id:number;code:string;label:string;amount:number;active:boolean};
type AuthRole="superadmin"|"company_admin"|"employee";
type StoreRule={cardPayment:boolean;receiptBarcode:boolean;receiptQr:boolean};
type AuthCompany={id:string;name:string;code:string;createdAt:number;allowedStores?:string[];allowCustomStore?:boolean;storeRules?:Record<string,StoreRule>};
type AuthUser={id:string;companyId:string|null;username:string;password:string;displayName:string;role:AuthRole;active:boolean;createdAt:number};
type EventScanRecord={id:string;code:string;format:string;kind:string;time:string;passenger?:string;from?:string;to?:string;flight?:string;seat?:string;personName?:string;status?:"saved"|"redeemed";savedAt?:string;redeemedAt?:string;lastRedeemedAt?:string;redeemCount?:number};
type RestaurantElementType="table"|"kitchen"|"counter"|"entrance";
type RestaurantServiceMode="all"|"drinks"|"food";
type RestaurantSurfaceKind="wall"|"door"|"window"|"opening";
type RestaurantSurface={id:string;kind:RestaurantSurfaceKind;x:number;y:number;length:number;rotation:number;confidence?:string};
type RestaurantElement={id:string;type:RestaurantElementType;x:number;y:number;w:number;h:number;label:string;number?:string;serviceMode?:RestaurantServiceMode;shape?:"round"|"rect";rotation?:number;confidence?:string;sourceCategory?:string};
type RestaurantLayout={width:number;height:number;mode:"manual"|"scan"|"roomplan";elements:RestaurantElement[];surfaces?:RestaurantSurface[];roomMeters?:{width:number;depth:number};scanSource?:string;updatedAt?:number};
type RestaurantCourse="starter"|"main"|"dessert"|"drinks"|"other";
type RestaurantOrderItem={lineId?:string;id:number;name:string;price:number;quantity:number;unit:string;icon:string;image?:string;course?:RestaurantCourse;guest?:number;modifiers?:string[];note?:string;itemStatus?:"new"|"preparing"|"done";allergens?:string[]};
type RestaurantOrder={id:string;tableId:string;tableLabel:string;items:RestaurantOrderItem[];total:number;status:"new"|"viewed"|"preparing"|"done";payment?:string|null;given?:number;change?:number;note?:string;createdBy?:string;createdByName?:string;assignedTo?:string;assignedToName?:string;orderType?:"dine_in"|"takeaway"|"delivery";guestCount?:number;version?:number;createdAt:number;updatedAt:number;unread:boolean};
type RestaurantReservation={id:string;tableId?:string;tableLabel?:string;guestName:string;guestCount:number;reservationAt:number;phone?:string;note?:string;status:string;createdAt:number};
type RestaurantPayment={id:string;tableId:string;tableLabel:string;amount:number;tipAmount:number;paymentMethod:string;cashGiven?:number;change?:number;splitMode:string;snapshot:any[];createdByName?:string;createdAt:number};
type RestaurantDevice={deviceId:string;name:string;kind:string;userName:string;lastSeen:number;locked:boolean;metadata?:Record<string,unknown>};
type RestaurantAudit={id:number;actorName:string;action:string;entityType:string;entityId:string;details:Record<string,unknown>;createdAt:number};
type RestaurantCashbook={id:string;kind:"deposit"|"withdrawal";amount:number;reason:string;createdByName:string;createdAt:number};
type RestaurantShift={id:string;userId?:string;userName:string;openedAt:number;closedAt:number|null;openingCash:number;closingCash:number|null;note:string};
type RestaurantSettings={soldOutProductIds?:string[];autoPauseThreshold?:number;waitWarningMinutes?:number;defaultOrderType?:"dine_in"|"takeaway"|"delivery";kitchenSound?:boolean;managerPinEnabled?:boolean};
type RestaurantScanPoint={id:string;type:RestaurantElementType;angle:number;label:string};
type TrueRoomScanSession={id:string;pairCode:string;secret:string;deepLink:string;nativeLink?:string;expiresAt:number;status:string;companyName?:string;storeName?:string};

type AccountState={customProducts:Product[];priceOverrides:Record<string,number>;coupons:Coupon[];settings:Settings;sales:number;transactions:number;stocks:Record<string,number>;customStores:CustomStore[];receiptHistory:Receipt[];eventScanHistory:EventScanRecord[]};
type CustomerDisplayItem={id:string;name:string;quantity:number;unit:string;unitPrice:number;total:number};
type CustomerDisplayPayload={status:"idle"|"shopping"|"payment"|"paid";storeName:string;storeType:string;logo:string;items:CustomerDisplayItem[];total:number;payment:"Bar"|"Karte"|null;given?:number;change?:number;receiptNumber?:string;updatedAt:number};
type AdMediaItem={id:string;path?:string;url:string;name:string;type:"image"|"video";mime?:string;createdAt:number;store?:string;durationSeconds?:number;playMode?:"duration"|"full";volume?:number;continueAudio?:boolean};
type BackgroundMusic={id:string;path?:string;url:string;name:string;mime?:string;store?:string;createdAt:number;sourceMediaId?:string};
type AdPreferences={autoProducts:boolean;media:AdMediaItem[];backgroundMusic:BackgroundMusic|null;musicEnabled:boolean;musicVolume:number;updatedAt:number};
type CustomerAdSlide=
  |{kind:"product";id:string;name:string;price:number;image?:string;icon?:string;durationSeconds:number}
  |{kind:"image";id:string;mediaId:string;url:string;name:string;durationSeconds:number}
  |{kind:"video";id:string;mediaId:string;url:string;name?:string;durationSeconds:number;playMode:"duration"|"full";volume:number;continueAudio:boolean};
type OpsBackup={id:string;label:string;isAuto:boolean;createdAt:number;createdByName?:string};
type OpsTrash={id:string;storeName?:string;entityType:string;entityId?:string;label?:string;deletedByName?:string;deletedAt:number;expiresAt?:number|null;payload?:Record<string,unknown>};
type OpsNotification={id:string;storeName?:string;title:string;body:string;level:"info"|"success"|"warning"|"error";meta?:Record<string,unknown>;createdAt:number;read:boolean};
type OpsCheck={name:string;label:string;ok:boolean;latencyMs?:number;error?:string;warning?:string;lastBackup?:number};
type OpsOnboarding={completed?:boolean;step?:number;brandDone?:boolean;storeDone?:boolean;paymentDone?:boolean;printerDone?:boolean;restaurantDone?:boolean;finishedAt?:number};
type OpsPayload={defaultStore?:string;customerPrinter?:string;kitchenPrinter?:string;barPrinter?:string;printMode?:"browser"|"disabled";notificationSound?:boolean};
const KASSENSPIEL_VERSION="1.0.0";

type NativeBarcodeDetector={detect:(source:HTMLVideoElement|HTMLCanvasElement)=>Promise<Array<{rawValue:string}>>};
type NativeBarcodeDetectorConstructor=new(options?:{formats?:string[]})=>NativeBarcodeDetector;

const AUTH_USERS_KEY="kassenspiel-v16-auth-users";
const AUTH_COMPANIES_KEY="kassenspiel-v16-auth-companies";
const AUTH_CURRENT_KEY="kassenspiel-v16-auth-current";
const AUTH_SESSION_KEY="kassenspiel-v16-auth-session";
const ACCOUNT_STATE_PREFIX="kassenspiel-v16-account-state";
const CUSTOMER_DISPLAY_KEY="kassenspiel-v16-customer-display";
const CUSTOMER_DISPLAY_CHANNEL="kassenspiel-v16-customer-display-live";
const accountStateKey=(id:string)=>`${ACCOUNT_STATE_PREFIX}-${id}`;
const ACCOUNT_SYNC_URL="https://uadlijkvzghxkwqgovmd.supabase.co/functions/v1/kassenspiel-sync";
const ACCOUNT_SYNC_KEY="sb_publishable_NR3a_qXX01JWHXDpXn1ftw_AD45VMze";
const accountSync=async(action:string,data:Record<string,unknown>={})=>{
  const token=typeof window!=="undefined"?localStorage.getItem(AUTH_SESSION_KEY)||"":"";
  const response=await fetch(ACCOUNT_SYNC_URL,{method:"POST",headers:{"content-type":"application/json","apikey":ACCOUNT_SYNC_KEY,"authorization":`Bearer ${token||ACCOUNT_SYNC_KEY}`},body:JSON.stringify({action,...data})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result?.ok===false)throw new Error(result?.error||"Synchronisierung fehlgeschlagen");
  return result;
};
const COMPANY_ADMIN_SYNC_URL="https://uadlijkvzghxkwqgovmd.supabase.co/functions/v1/kassenspiel-company-admin";
const companyAdminSync=async(action:string,data:Record<string,unknown>={})=>{
  const token=typeof window!=="undefined"?localStorage.getItem(AUTH_SESSION_KEY)||"":"";
  const response=await fetch(COMPANY_ADMIN_SYNC_URL,{method:"POST",headers:{"content-type":"application/json","apikey":ACCOUNT_SYNC_KEY,"authorization":`Bearer ${token||ACCOUNT_SYNC_KEY}`},body:JSON.stringify({action,...data})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result?.ok===false)throw new Error(result?.error||"Firmenverwaltung fehlgeschlagen");
  return result;
};
const PUBLIC_RECEIPT_SYNC_URL="https://uadlijkvzghxkwqgovmd.supabase.co/functions/v1/kassenspiel-public-receipt";
const publicReceiptSync=async(action:string,data:Record<string,unknown>={})=>{
  const token=typeof window!=="undefined"?localStorage.getItem(AUTH_SESSION_KEY)||"":"";
  const authorization=action==="get"?ACCOUNT_SYNC_KEY:(token||ACCOUNT_SYNC_KEY);
  const response=await fetch(PUBLIC_RECEIPT_SYNC_URL,{method:"POST",headers:{"content-type":"application/json","apikey":ACCOUNT_SYNC_KEY,"authorization":`Bearer ${authorization}`},body:JSON.stringify({action,...data}),cache:"no-store"});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result?.ok===false)throw new Error(result?.error||"Digitaler Kundenbon nicht erreichbar");
  return result;
};

const OPS_SYNC_URL="https://uadlijkvzghxkwqgovmd.supabase.co/functions/v1/kassenspiel-ops-sync";
const opsSync=async(action:string,data:Record<string,unknown>={})=>{
  const token=typeof window!=="undefined"?localStorage.getItem(AUTH_SESSION_KEY)||"":"";
  if(!token)throw new Error("Bitte neu anmelden.");
  const response=await fetch(OPS_SYNC_URL,{method:"POST",headers:{"content-type":"application/json","apikey":ACCOUNT_SYNC_KEY,"authorization":`Bearer ${token}`},body:JSON.stringify({action,...data}),cache:"no-store"});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result?.ok===false)throw new Error(result?.error||"Systemverwaltung nicht erreichbar");
  return result;
};

const DISPLAY_SYNC_URL="https://uadlijkvzghxkwqgovmd.supabase.co/functions/v1/kassenspiel-display-sync";
const displaySync=async(action:string,data:Record<string,unknown>={})=>{
  const token=typeof window!=="undefined"?localStorage.getItem(AUTH_SESSION_KEY)||"":"";
  if(!token)throw new Error("Bitte neu anmelden.");
  const response=await fetch(DISPLAY_SYNC_URL,{method:"POST",headers:{"content-type":"application/json","apikey":ACCOUNT_SYNC_KEY,"authorization":`Bearer ${token}`},body:JSON.stringify({action,...data}),cache:"no-store"});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result?.ok===false)throw new Error(result?.error||"Live-Kundenansicht nicht erreichbar");
  return result;
};

const RESTAURANT_SYNC_URL="https://uadlijkvzghxkwqgovmd.supabase.co/functions/v1/kassenspiel-restaurant-sync";
const restaurantSync=async(action:string,data:Record<string,unknown>={})=>{
  const token=typeof window!=="undefined"?localStorage.getItem(AUTH_SESSION_KEY)||"":"";
  if(!token)throw new Error("Bitte neu anmelden.");
  const response=await fetch(RESTAURANT_SYNC_URL,{method:"POST",headers:{"content-type":"application/json","apikey":ACCOUNT_SYNC_KEY,"authorization":`Bearer ${token}`},body:JSON.stringify({action,...data}),cache:"no-store"});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result?.ok===false)throw new Error(result?.error||"Restaurant-Synchronisierung fehlgeschlagen");
  return result;
};

const ROOMSCAN_SYNC_URL="https://uadlijkvzghxkwqgovmd.supabase.co/functions/v1/kassenspiel-roomscan";
const roomScanSync=async(action:string,data:Record<string,unknown>={})=>{
  const token=typeof window!=="undefined"?localStorage.getItem(AUTH_SESSION_KEY)||"":"";
  if(!token)throw new Error("Bitte neu anmelden.");
  const response=await fetch(ROOMSCAN_SYNC_URL,{method:"POST",headers:{"content-type":"application/json","apikey":ACCOUNT_SYNC_KEY,"authorization":`Bearer ${token}`},body:JSON.stringify({action,...data}),cache:"no-store"});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result?.ok===false)throw new Error(result?.error||"Echter Raumscan nicht erreichbar");
  return result;
};

const AD_MEDIA_SYNC_URL="https://uadlijkvzghxkwqgovmd.supabase.co/functions/v1/kassenspiel-ad-media";
const AD_MEDIA_BUCKET="kassenspiel-ads";
const AD_STORAGE_URL="https://uadlijkvzghxkwqgovmd.supabase.co";
const adMediaSync=async(action:string,data:Record<string,unknown>={})=>{
  const token=typeof window!=="undefined"?localStorage.getItem(AUTH_SESSION_KEY)||"":"";
  if(!token)throw new Error("Bitte neu anmelden.");
  const response=await fetch(AD_MEDIA_SYNC_URL,{method:"POST",headers:{"content-type":"application/json","apikey":ACCOUNT_SYNC_KEY,"authorization":`Bearer ${token}`},body:JSON.stringify({action,...data}),cache:"no-store"});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result?.ok===false)throw new Error(result?.error||"Werbung konnte nicht synchronisiert werden");
  return result;
};
const uploadAdFileToSignedUrl=async(prep:any,file:File)=>{
  const bucket=String(prep?.bucket||AD_MEDIA_BUCKET);
  const path=String(prep?.path||"");
  const token=String(prep?.token||"");
  if(!path||!token)throw new Error("Upload konnte nicht vorbereitet werden.");
  const encodedPath=path.split("/").map(segment=>encodeURIComponent(segment)).join("/");
  const uploadUrl=`${AD_STORAGE_URL}/storage/v1/object/upload/sign/${encodeURIComponent(bucket)}/${encodedPath}?token=${encodeURIComponent(token)}`;
  const form=new FormData();
  form.append("cacheControl","3600");
  form.append("",file,file.name);
  const response=await fetch(uploadUrl,{method:"PUT",headers:{"apikey":ACCOUNT_SYNC_KEY,"authorization":`Bearer ${ACCOUNT_SYNC_KEY}`,"x-upsert":"false"},body:form});
  if(!response.ok){
    const detail=await response.json().catch(async()=>({message:await response.text().catch(()=>"")}));
    throw new Error(detail?.message||detail?.error||`Upload fehlgeschlagen (${response.status})`);
  }
};
const defaultAuthCompany:AuthCompany={id:"star-markt",name:"Star Markt",code:"STAR-001",createdAt:Date.now()};
const defaultSuperAdmin:AuthUser={id:"global-admin",companyId:null,username:"admin",password:"1234",displayName:"Großer Admin",role:"superadmin",active:true,createdAt:Date.now()};
const authUid=()=>`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`;
const normalizeAuthUsername=(value:string)=>value.trim().toLowerCase();
const normalizeCompanyCode=(value:string)=>value.trim().toUpperCase().replace(/\s+/g,"");

const defaultProducts:Product[]=[
  {id:1,name:"Vollmilch",price:1.49,category:"Kühlregal",icon:"🥛",unit:"1 L",barcode:"400001",color:"#e9f4ff",image:"https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=500&q=80"},{id:2,name:"Naturjoghurt",price:1.29,category:"Kühlregal",icon:"🥣",unit:"500 g",barcode:"400002",color:"#f2ecff",image:"https://images.unsplash.com/photo-1571212515416-fca77afa0b1f?auto=format&fit=crop&w=500&q=80"},{id:3,name:"Gouda Käse",price:2.79,category:"Kühlregal",icon:"🧀",unit:"250 g",barcode:"400003",color:"#fff3cf",image:"https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?auto=format&fit=crop&w=500&q=80"},{id:4,name:"Butter",price:2.19,category:"Kühlregal",icon:"🧈",unit:"250 g",barcode:"400004",color:"#fff8d8",image:"https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=500&q=80"},
  {id:5,name:"Äpfel",price:2.49,category:"Obst & Gemüse",icon:"🍎",unit:"1 kg",barcode:"400005",color:"#ffe7e5",image:"https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=500&q=80"},{id:6,name:"Bananen",price:1.69,category:"Obst & Gemüse",icon:"🍌",unit:"1 kg",barcode:"400006",color:"#fff6c9",image:"https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=500&q=80"},{id:7,name:"Tomaten",price:2.99,category:"Obst & Gemüse",icon:"🍅",unit:"500 g",barcode:"400007",color:"#ffe3df",image:"https://images.unsplash.com/photo-1561136594-7f68413baa99?auto=format&fit=crop&w=500&q=80"},{id:8,name:"Gurke",price:.99,category:"Obst & Gemüse",icon:"🥒",unit:"Stück",barcode:"400008",color:"#e2f6df",image:"https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&w=500&q=80"},
  {id:9,name:"Bauernbrot",price:2.89,category:"Backwaren",icon:"🍞",unit:"750 g",barcode:"400009",color:"#f7e7d2",image:"https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=500&q=80"},{id:10,name:"Croissant",price:.89,category:"Backwaren",icon:"🥐",unit:"Stück",barcode:"400010",color:"#fff0d7",image:"https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=500&q=80"},{id:11,name:"Mineralwasser",price:.79,category:"Getränke",icon:"💧",unit:"1,5 L",barcode:"400011",color:"#e1f5ff",image:"https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=500&q=80"},{id:12,name:"Orangensaft",price:2.39,category:"Getränke",icon:"🍊",unit:"1 L",barcode:"400012",color:"#ffecd2",image:"https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=500&q=80"},{id:13,name:"Cola",price:1.49,category:"Getränke",icon:"🥤",unit:"1 L",barcode:"400013",color:"#eee7e3",image:"https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=500&q=80"},{id:14,name:"Nudeln",price:1.19,category:"Vorrat",icon:"🍝",unit:"500 g",barcode:"400014",color:"#fff0c7",image:"https://images.unsplash.com/photo-1551892374-ecf8754cf8b0?auto=format&fit=crop&w=500&q=80"},{id:15,name:"Reis",price:2.59,category:"Vorrat",icon:"🍚",unit:"1 kg",barcode:"400015",color:"#f4f0e8",image:"https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=500&q=80"},{id:16,name:"Schokolade",price:1.39,category:"Süßes",icon:"🍫",unit:"100 g",barcode:"400016",color:"#eee1db",image:"https://images.unsplash.com/photo-1575377427642-087cf684f29d?auto=format&fit=crop&w=500&q=80"}
];
const shopProducts:Product[]=[
  {id:101,name:"Super E10",price:1.79,category:"Kraftstoff",icon:"⛽",unit:"Liter",barcode:"510001",color:"#e8f1eb",storeType:"Tanke",image:"https://images.unsplash.com/photo-1527018601619-a508a2be00cd?auto=format&fit=crop&w=500&q=80"},
  {id:102,name:"Diesel",price:1.69,category:"Kraftstoff",icon:"⛽",unit:"Liter",barcode:"510002",color:"#ece9df",storeType:"Tanke",image:"https://images.unsplash.com/photo-1545262810-77515befe149?auto=format&fit=crop&w=500&q=80"},
  {id:103,name:"Motoröl 5W-30",price:14.99,category:"Autozubehör",icon:"🛢️",unit:"1 L",barcode:"510003",color:"#ececec",storeType:"Tanke",image:"https://images.unsplash.com/photo-1635773054018-71c7234fe753?auto=format&fit=crop&w=500&q=80"},
  {id:104,name:"Premium Autowäsche",price:12.99,category:"Waschanlage",icon:"🚿",unit:"Programm",barcode:"510004",color:"#e4f4fa",storeType:"Tanke",image:"https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=500&q=80"},
  {id:201,name:"Bausteine-Set",price:29.99,category:"Bauen",icon:"🧱",unit:"Set",barcode:"520001",color:"#fff2d7",storeType:"Spielzeugladen",image:"https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=500&q=80"},
  {id:202,name:"Teddybär",price:18.99,category:"Plüschtiere",icon:"🧸",unit:"Stück",barcode:"520002",color:"#f7e8dc",storeType:"Spielzeugladen",image:"https://images.unsplash.com/photo-1559454403-b8fb88521f11?auto=format&fit=crop&w=500&q=80"},
  {id:203,name:"Ferngesteuertes Auto",price:39.99,category:"Fahrzeuge",icon:"🏎️",unit:"Stück",barcode:"520003",color:"#e5eef7",storeType:"Spielzeugladen",image:"https://images.unsplash.com/photo-1594787318286-3d835c1d207f?auto=format&fit=crop&w=500&q=80"},
  {id:204,name:"Puzzle 1000 Teile",price:13.49,category:"Spiele",icon:"🧩",unit:"Stück",barcode:"520004",color:"#f0e9fa",storeType:"Spielzeugladen",image:"https://images.unsplash.com/photo-1611996575749-79a3a250f948?auto=format&fit=crop&w=500&q=80"},
  {id:301,name:"Bargeldabhebung",price:100,category:"Bankservice",icon:"💶",unit:"Vorgang",barcode:"530001",color:"#e9f5ed",storeType:"Bank",image:"https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&w=500&q=80"},
  {id:302,name:"Überweisung",price:2.5,category:"Bankservice",icon:"↗️",unit:"Gebühr",barcode:"530002",color:"#e8eef8",storeType:"Bank",image:"https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=500&q=80"},
  {id:303,name:"Kontoeröffnung",price:9.99,category:"Bankservice",icon:"🏦",unit:"Service",barcode:"530003",color:"#eceff2",storeType:"Bank",image:"https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=500&q=80"},
  {id:304,name:"Schließfach",price:79,category:"Bankservice",icon:"🔐",unit:"Jahr",barcode:"530004",color:"#f1eadf",storeType:"Bank",image:"https://images.unsplash.com/photo-1565514020179-026b92b84bb6?auto=format&fit=crop&w=500&q=80"},
  {id:401,name:"Wohnsofa",price:799,category:"Wohnzimmer",icon:"🛋️",unit:"Stück",barcode:"540001",color:"#eee8e1",storeType:"Möbelladen",image:"https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=500&q=80"},
  {id:402,name:"Esstisch",price:449,category:"Esszimmer",icon:"🪵",unit:"Stück",barcode:"540002",color:"#efe6dc",storeType:"Möbelladen",image:"https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=500&q=80"},
  {id:403,name:"Esszimmerstuhl",price:129,category:"Esszimmer",icon:"🪑",unit:"Stück",barcode:"540003",color:"#eee9e2",storeType:"Möbelladen",image:"https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=500&q=80"},
  {id:404,name:"Stehlampe",price:89.99,category:"Beleuchtung",icon:"💡",unit:"Stück",barcode:"540004",color:"#fff3d7",storeType:"Möbelladen",image:"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=500&q=80"},
  {id:501,name:"Kompaktwagen",price:21990,category:"Autos",icon:"🚗",unit:"Fahrzeug",barcode:"550001",color:"#e7edf2",storeType:"Fahrzeugladen",image:"https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=500&q=80"},
  {id:502,name:"SUV",price:38990,category:"Autos",icon:"🚙",unit:"Fahrzeug",barcode:"550002",color:"#e8ecef",storeType:"Fahrzeugladen",image:"https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=500&q=80"},
  {id:503,name:"Motorrad",price:12990,category:"Motorräder",icon:"🏍️",unit:"Fahrzeug",barcode:"550003",color:"#ece8e8",storeType:"Fahrzeugladen",image:"https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=500&q=80"},
  {id:504,name:"E-Bike",price:2899,category:"Fahrräder",icon:"🚲",unit:"Fahrzeug",barcode:"550004",color:"#e6f0eb",storeType:"Fahrzeugladen",image:"https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=500&q=80"},
];
const storeOptions:{type:StoreType;icon:string;description:string}[]=[
  {type:"Tanke",icon:"⛽",description:"Kraftstoff, Autowäsche und Zubehör"},{type:"Supermarkt",icon:"🛒",description:"Lebensmittel, Getränke und Haushalt"},{type:"Spielzeugladen",icon:"🧸",description:"Spiele, Bausteine und Spielzeug"},{type:"Bank",icon:"🏦",description:"Bankgeschäfte und Services"},{type:"Möbelladen",icon:"🛋️",description:"Möbel und Einrichtung"},{type:"Fahrzeugladen",icon:"🚗",description:"Autos, Motorräder und Fahrräder"},{type:"Restaurant",icon:"🍽️",description:"Speisen, Getränke, Take-away und Gastro"},{type:"Event",icon:"🎟️",description:"Tickets, Boarding-Pässe und Einlass"},{type:"Alle",icon:"▦",description:"Alle Läden und alle Produkte"},
];
type CommonsImageResponse={query?:{pages?:Record<string,{imageinfo?:Array<{thumburl?:string;url?:string}>}>}};
const catalogProducts=[...defaultProducts,...shopProducts];
async function findProductImageByName(name:string,category:string){
  const normalized=name.toLocaleLowerCase("de-DE");
  const catalogMatch=catalogProducts.find(product=>normalized.includes(product.name.toLocaleLowerCase("de-DE"))||product.name.toLocaleLowerCase("de-DE").includes(normalized));
  if(catalogMatch?.image)return catalogMatch.image;
  try{
    const query=`${name} ${category} Produkt`;
    const url=`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${encodeURIComponent(query)}&prop=imageinfo&iiprop=url&iiurlwidth=700&format=json&origin=*`;
    const response=await fetch(url);
    if(!response.ok)return "";
    const data=await response.json() as CommonsImageResponse;
    return Object.values(data.query?.pages||{}).map(page=>page.imageinfo?.[0]?.thumburl||page.imageinfo?.[0]?.url||"").find(Boolean)||"";
  }catch{return ""}
}
const DEFAULT_STORE_RULE:StoreRule={cardPayment:true,receiptBarcode:true,receiptQr:true};
const normalizeStoreRule=(rule?:Partial<StoreRule>|null):StoreRule=>({cardPayment:rule?.cardPayment!==false,receiptBarcode:rule?.receiptBarcode!==false,receiptQr:rule?.receiptQr!==false});
const money=(v:number)=>new Intl.NumberFormat("de-DE",{style:"currency",currency:"EUR"}).format(v);

const youtubeVideoId=(url:string)=>{
  try{
    const parsed=new URL(url);
    let id="";
    if(parsed.hostname.includes("youtu.be"))id=parsed.pathname.split("/").filter(Boolean)[0]||"";
    else if(parsed.hostname.includes("youtube.com")||parsed.hostname.includes("youtube-nocookie.com")){
      id=parsed.searchParams.get("v")||"";
      if(!id&&parsed.pathname.includes("/shorts/"))id=parsed.pathname.split("/shorts/")[1]?.split("/")[0]||"";
      if(!id&&parsed.pathname.includes("/embed/"))id=parsed.pathname.split("/embed/")[1]?.split("/")[0]||"";
    }
    return id;
  }catch{return ""}
};
let youtubeApiPromise:Promise<any>|null=null;
const loadYoutubeApi=()=>{
  if(typeof window==="undefined")return Promise.reject(new Error("YouTube ist nur im Browser verfügbar."));
  const w=window as any;
  if(w.YT?.Player)return Promise.resolve(w.YT);
  if(youtubeApiPromise)return youtubeApiPromise;
  youtubeApiPromise=new Promise((resolve,reject)=>{
    const previous=w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady=()=>{try{previous?.()}catch{};if(w.YT?.Player)resolve(w.YT);else reject(new Error("YouTube Player konnte nicht geladen werden."))};
    const existing=document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if(!existing){
      const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.async=true;script.onerror=()=>reject(new Error("YouTube Player konnte nicht geladen werden."));document.head.appendChild(script);
    }
    window.setTimeout(()=>{if(w.YT?.Player)resolve(w.YT)},2500);
  });
  return youtubeApiPromise;
};

function ManagedYoutubePlayer({url,visible,keepAudio,loopPlayback=false,volume,soundEnabled,onEnded,preview=false}:{url:string;visible:boolean;keepAudio:boolean;loopPlayback?:boolean;volume:number;soundEnabled:boolean;onEnded?:()=>void;preview?:boolean}){
  const hostRef=useRef<HTMLDivElement|null>(null),playerRef=useRef<any>(null),endedRef=useRef(onEnded);
  const id=youtubeVideoId(url);
  useEffect(()=>{endedRef.current=onEnded},[onEnded]);
  useEffect(()=>{
    if(!id||!hostRef.current)return;
    let cancelled=false;
    void loadYoutubeApi().then((YT:any)=>{
      if(cancelled||!hostRef.current)return;
      try{
        playerRef.current=new YT.Player(hostRef.current,{
          videoId:id,
          playerVars:{autoplay:preview?0:1,controls:preview?1:0,playsinline:1,rel:0,modestbranding:1,loop:(keepAudio||loopPlayback)?1:0,playlist:(keepAudio||loopPlayback)?id:undefined},
          events:{
            onReady:(event:any)=>{
              try{event.target.setVolume(Math.round(Math.max(0,Math.min(1,volume))*100));if(soundEnabled)event.target.unMute();else event.target.mute();if(!preview)event.target.playVideo()}catch{}
            },
            onStateChange:(event:any)=>{
              if(event.data===0){
                if(keepAudio||loopPlayback){try{event.target.seekTo(0);event.target.playVideo()}catch{}}
                else endedRef.current?.();
              }
            }
          }
        });
      }catch{}
    }).catch(()=>{});
    return()=>{cancelled=true;try{playerRef.current?.destroy?.()}catch{}playerRef.current=null};
  },[id,preview,loopPlayback]);
  useEffect(()=>{
    const player=playerRef.current;if(!player)return;
    try{
      player.setVolume(Math.round(Math.max(0,Math.min(1,volume))*100));
      if(soundEnabled)player.unMute();else player.mute();
      if(preview)return;
      if(visible||keepAudio)player.playVideo();else player.pauseVideo();
    }catch{}
  },[visible,keepAudio,volume,soundEnabled,preview]);
  return <div className={`managed-youtube-player ${visible?"visible":"audio-only"} ${preview?"preview":""}`}><div ref={hostRef}/></div>;
}

function ManagedDirectVideo({url,visible,keepAudio,loopPlayback=false,volume,soundEnabled,onEnded,preview=false}:{url:string;visible:boolean;keepAudio:boolean;loopPlayback?:boolean;volume:number;soundEnabled:boolean;onEnded?:()=>void;preview?:boolean}){
  const ref=useRef<HTMLVideoElement|null>(null);
  useEffect(()=>{const video=ref.current;if(!video)return;video.volume=Math.max(0,Math.min(1,volume));video.muted=!soundEnabled&&!preview;if(!preview&&(visible||keepAudio))void video.play().catch(()=>{});else if(!preview&&!visible&&!keepAudio)video.pause()},[visible,keepAudio,volume,soundEnabled,preview,url]);
  return <video ref={ref} className={`managed-direct-video ${visible?"visible":"audio-only"} ${preview?"preview":""}`} src={url} autoPlay={!preview} muted={!soundEnabled&&!preview} loop={keepAudio||loopPlayback} playsInline controls={preview} preload="metadata" onEnded={()=>{if(!keepAudio&&!loopPlayback)onEnded?.()}}/>;
}

function BackgroundAudioPlayer({music,enabled,volume,soundEnabled}:{music:BackgroundMusic|null;enabled:boolean;volume:number;soundEnabled:boolean}){
  const audioRef=useRef<HTMLAudioElement|null>(null);
  useEffect(()=>{const audio=audioRef.current;if(!audio)return;audio.volume=Math.max(0,Math.min(1,volume));audio.muted=!soundEnabled;if(enabled&&soundEnabled)void audio.play().catch(()=>{});else if(!enabled)audio.pause()},[enabled,volume,soundEnabled,music?.url]);
  if(!music||!enabled)return null;
  if(youtubeVideoId(music.url))return <ManagedYoutubePlayer url={music.url} visible={false} keepAudio loopPlayback volume={volume} soundEnabled={soundEnabled}/>;
  if(String(music.mime||"").startsWith("video/")||/\.(mp4|webm|mov|m4v)(?:$|\?)/i.test(music.url))return <ManagedDirectVideo url={music.url} visible={false} keepAudio loopPlayback volume={volume} soundEnabled={soundEnabled}/>;
  return <audio ref={audioRef} src={music.url} autoPlay loop className="customer-background-audio"/>;
}

const measureData=(unit:string)=>{const match=unit.trim().match(/^(\d+(?:[,.]\d+)?)\s*(kg|g|ml|l|liter|mm|cm|m)$/i);if(!match)return null;const amount=Number(match[1].replace(",",".")),name=match[2].toLowerCase();const factors:Record<string,number>={g:1,kg:1000,ml:1,l:1000,liter:1000,mm:1,cm:10,m:1000};const group=name==="g"||name==="kg"?"weight":name==="ml"||name==="l"||name==="liter"?"volume":"length";return{amount,unit:name==="liter"?"L":name,factor:factors[name],group}};
const measureUnits=(group?:string)=>group==="weight"?["g","kg"]:group==="volume"?["ml","L"]:group==="length"?["mm","cm","m"]:[];
const barcodeCandidates=(video:HTMLVideoElement)=>{const source=document.createElement("canvas");source.width=video.videoWidth;source.height=video.videoHeight;const sourceCtx=source.getContext("2d");if(!sourceCtx)return[];sourceCtx.drawImage(video,0,0);const crop=document.createElement("canvas"),sw=Math.round(source.width*.88),sh=Math.round(source.height*.58);crop.width=Math.max(1,sw);crop.height=Math.max(1,sh);crop.getContext("2d")?.drawImage(source,(source.width-sw)/2,(source.height-sh)/2,sw,sh,0,0,sw,sh);const enhanced=document.createElement("canvas");enhanced.width=crop.width;enhanced.height=crop.height;const enhancedCtx=enhanced.getContext("2d");if(enhancedCtx){enhancedCtx.filter="grayscale(1) contrast(2.5) brightness(1.08)";enhancedCtx.drawImage(crop,0,0)}const results=[source,crop,enhanced];for(const angle of[-12,-7,7,12]){const rotated=document.createElement("canvas");rotated.width=enhanced.width;rotated.height=enhanced.height;const ctx=rotated.getContext("2d");if(!ctx)continue;ctx.fillStyle="#fff";ctx.fillRect(0,0,rotated.width,rotated.height);ctx.translate(rotated.width/2,rotated.height/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(enhanced,-enhanced.width/2,-enhanced.height/2);results.push(rotated)}return results};

function ReceiptBarcode({value}:{value:string}){
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  useEffect(()=>{const canvas=canvasRef.current;if(!canvas)return;try{bwipjs.toCanvas(canvas,{bcid:"code128",text:value,scale:2,height:12,includetext:false,paddingwidth:0,paddingheight:0})}catch{}},[value]);
  return <div className="receipt-barcode"><canvas ref={canvasRef}/><small>{value}</small></div>;
}

function ReceiptQr({value}:{value:string}){
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  useEffect(()=>{const canvas=canvasRef.current;if(!canvas)return;try{bwipjs.toCanvas(canvas,{bcid:"qrcode",text:`KSBON:${value}`,scale:3,paddingwidth:0,paddingheight:0})}catch{}},[value]);
  return <div className="receipt-qr"><canvas ref={canvasRef}/><small>QR · Bon {value.slice(-8)}</small></div>;
}

function ProductBarcodePreview({value}:{value:string}){
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  useEffect(()=>{const canvas=canvasRef.current;if(!canvas||!value)return;try{bwipjs.toCanvas(canvas,{bcid:"ean13",text:value,scale:2,height:12,includetext:true,textsize:9,paddingwidth:0,paddingheight:0})}catch{}},[value]);
  return <div className="product-barcode-preview"><canvas ref={canvasRef}/><small>Automatisch erzeugter Produktbarcode</small></div>;
}

function RoomScanPairQr({value}:{value:string}){
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  useEffect(()=>{const canvas=canvasRef.current;if(!canvas||!value)return;try{bwipjs.toCanvas(canvas,{bcid:"qrcode",text:value,scale:5,paddingwidth:2,paddingheight:2})}catch{}},[value]);
  return <div className="roomscan-pair-qr"><canvas ref={canvasRef}/></div>;
}

function CustomerReceiptQr({value}:{value:string}){
  const canvasRef=useRef<HTMLCanvasElement|null>(null);
  useEffect(()=>{const canvas=canvasRef.current;if(!canvas||!value)return;try{bwipjs.toCanvas(canvas,{bcid:"qrcode",text:value,scale:6,paddingwidth:2,paddingheight:2})}catch{}},[value]);
  return <div className="customer-receipt-qr-code"><canvas ref={canvasRef}/></div>;
}

function ReceiptPaper({receipt,settings,rule=DEFAULT_STORE_RULE,className=""}:{receipt:Receipt;settings:Settings;rule?:StoreRule;className?:string}){
  return <article className={`receipt-paper ${className}`}>
    <header>{settings.logo?<img src={settings.logo} alt="Ladenlogo"/>:<h2>{settings.storeName||"MEIN LADEN"}</h2>}<p>{receipt.kind==="return"?"RÜCKGABEBON":"KASSENBON"}</p></header>
    <div className="receipt-meta"><span>{receipt.date}</span><span>Bon {receipt.number}</span></div><div className="receipt-rule"/>
    <div className="receipt-lines">{receipt.items.map(item=><div key={item.id}><span>{item.quantity} × {item.name}<small>{money(item.price)} / {item.unit}</small></span><b>{money(item.price*item.quantity)}</b></div>)}</div>
    <div className="receipt-rule"/><div className="receipt-sum"><p><span>SUMME</span><strong>{money(receipt.total)}</strong></p><p><span>Enthaltene MwSt. 19 %</span><span>{money(receipt.tax)}</span></p><p><span>Zahlung</span><span>{receipt.payment}</span></p>{receipt.originalNumber&&<p><span>Originalbon</span><span>{receipt.originalNumber}</span></p>}{receipt.payment==="Bar"&&<><p><span>Gegeben</span><span>{money(receipt.given||0)}</span></p><p><span>Rückgeld</span><strong>{money(receipt.change||0)}</strong></p></>}</div>
    {receipt.note&&<><div className="receipt-rule"/><p className="receipt-note">Notiz: {receipt.note}</p></>}<div className="receipt-rule"/><div className="receipt-code-grid">{rule.receiptBarcode&&<ReceiptBarcode value={receipt.barcode}/>} {rule.receiptQr&&<ReceiptQr value={receipt.barcode}/>}</div><footer>{receipt.kind==="return"?"Rückgabe erfolgreich verbucht.":"Vielen Dank für Ihren Einkauf!"}<small>{rule.receiptBarcode||rule.receiptQr?"Barcode oder QR-Code scannen, um diesen Bon digital zu öffnen.":"Digitaler Boncode ist für diesen Laden deaktiviert."}</small></footer>
  </article>
}

export default function Home(){
  const [loggedIn,setLoggedIn]=useState(false),[loginError,setLoginError]=useState(""),[username,setUsername]=useState(""),[password,setPassword]=useState("");
  const [currentAuthUser,setCurrentAuthUser]=useState<AuthUser|null>(null),[authUsers,setAuthUsers]=useState<AuthUser[]>([]),[authCompanies,setAuthCompanies]=useState<AuthCompany[]>([]);
  const [authView,setAuthView]=useState<"login"|"company"|"employee">("login"),[authNotice,setAuthNotice]=useState("");
  const [companySignup,setCompanySignup]=useState({companyName:"",displayName:"",username:"",password:""});
  const [employeeSignup,setEmployeeSignup]=useState({companyCode:"",displayName:"",username:"",password:""});
  const [showAccountManager,setShowAccountManager]=useState(false),[accountDraft,setAccountDraft]=useState({companyId:"",displayName:"",username:"",password:"",role:"employee" as AuthRole});
  const [companyDraft,setCompanyDraft]=useState({companyName:"",displayName:"",username:"",password:"",allowedStores:["Supermarkt"] as string[],customStoreName:"",allowCustomStore:false});
  const [editingCompanyId,setEditingCompanyId]=useState<string|null>(null),[companyPermissionDraft,setCompanyPermissionDraft]=useState({allowedStores:[] as string[],allowCustomStore:false});
  const [storeType,setStoreType]=useState<StoreType|null>(null);
  const [customProducts,setCustomProducts]=useState<Product[]>([]),[settings,setSettings]=useState<Settings>({storeName:"Mein Supermarkt",logo:"",adVideos:[]}),[hydrated,setHydrated]=useState(false);
  const [cart,setCart]=useState<CartItem[]>([]),[category,setCategory]=useState("Alle"),[search,setSearch]=useState(""),[barcode,setBarcode]=useState(""),[notice,setNotice]=useState("Kasse bereit");
  const [payment,setPayment]=useState<null|"cash"|"card">(null),[paymentAmount,setPaymentAmount]=useState(""),[cash,setCash]=useState(""),[paymentCouponCode,setPaymentCouponCode]=useState(""),[paymentCoupon,setPaymentCoupon]=useState<Coupon|null>(null),[paymentCouponError,setPaymentCouponError]=useState(""),[receipt,setReceipt]=useState<Receipt|null>(null),[sales,setSales]=useState(0),[transactions,setTransactions]=useState(0),[clock,setClock]=useState("--:--");
  const [customerFinalReceipt,setCustomerFinalReceipt]=useState<Receipt|null>(null);
  const [showCustomerMode,setShowCustomerMode]=useState(false);
  const [remoteCustomerData,setRemoteCustomerData]=useState<CustomerDisplayPayload|null>(null),[customerLiveConnected,setCustomerLiveConnected]=useState(false),[customerLiveError,setCustomerLiveError]=useState("");
  const [showProduct,setShowProduct]=useState(false),[productError,setProductError]=useState(""),[autoImageLoading,setAutoImageLoading]=useState(false),[showSettings,setShowSettings]=useState(false),[logoDraft,setLogoDraft]=useState(""),[storeDraft,setStoreDraft]=useState("Mein Supermarkt");
  const [customerAdIndex,setCustomerAdIndex]=useState(0),[adSoundEnabled,setAdSoundEnabled]=useState(false);
  const [adPreferences,setAdPreferences]=useState<AdPreferences>({autoProducts:true,media:[],backgroundMusic:null,musicEnabled:false,musicVolume:.55,updatedAt:0}),[adMediaLoading,setAdMediaLoading]=useState(false),[adMediaError,setAdMediaError]=useState("");
  const [showAdManager,setShowAdManager]=useState(false),[adUrlDraft,setAdUrlDraft]=useState(""),[adUrlName,setAdUrlName]=useState(""),[adTargetStore,setAdTargetStore]=useState("Alle"),[adMusicStore,setAdMusicStore]=useState("Alle");
  const [receiptHistory,setReceiptHistory]=useState<Receipt[]>([]),[showHistory,setShowHistory]=useState(false),[editingReceipt,setEditingReceipt]=useState<Receipt|null>(null);
  const [customerReceiptQr,setCustomerReceiptQr]=useState<{receipt:Receipt;url:string;token:string}|null>(null),[customerReceiptQrLoading,setCustomerReceiptQrLoading]=useState(false),[customerReceiptQrError,setCustomerReceiptQrError]=useState("");
  const [showStoreRules,setShowStoreRules]=useState(false),[storeRuleCompanyId,setStoreRuleCompanyId]=useState(""),[storeRuleDraft,setStoreRuleDraft]=useState<Record<string,StoreRule>>({}),[storeRuleNotice,setStoreRuleNotice]=useState("");
  const [showReceiptScanner,setShowReceiptScanner]=useState(false),[receiptScannerError,setReceiptScannerError]=useState(""),[receiptManualCode,setReceiptManualCode]=useState("");
  const [showPrintManager,setShowPrintManager]=useState(false),[printSelection,setPrintSelection]=useState<string[]>([]);
  const [priceOverrides,setPriceOverrides]=useState<Record<string,number>>({}),[editingProduct,setEditingProduct]=useState<Product|null>(null),[editPrice,setEditPrice]=useState("");
  const [coupons,setCoupons]=useState<Coupon[]>([]),[showCoupons,setShowCoupons]=useState(false),[couponError,setCouponError]=useState(""),[couponDraft,setCouponDraft]=useState({code:"",label:"Angebot",amount:""});
  const [measuringItem,setMeasuringItem]=useState<CartItem|null>(null),[measureAmount,setMeasureAmount]=useState(""),[measureUnit,setMeasureUnit]=useState("");
  const [newProduct,setNewProduct]=useState({name:"",price:"",amount:"1",measure:"Stück",category:"Eigene Artikel",barcode:"",icon:"📦",image:"",stock:"25"});
  const [scannerMode,setScannerMode]=useState<null|"checkout"|"mde"|"new"|"coupon">(null),[scannerError,setScannerError]=useState(""),[scanSnapStatus,setScanSnapStatus]=useState("");
  const [stocks,setStocks]=useState<Record<string,number>>({}),[mdeProduct,setMdeProduct]=useState<Product|null>(null),[customStores,setCustomStores]=useState<CustomStore[]>([]);
  const [showPhotoCamera,setShowPhotoCamera]=useState(false),[photoCameraError,setPhotoCameraError]=useState("");
  const videoRef=useRef<HTMLVideoElement|null>(null),scannerControlsRef=useRef<IScannerControls|null>(null),scanLockRef=useRef(false);
  const receiptVideoRef=useRef<HTMLVideoElement|null>(null),receiptScannerControlsRef=useRef<IScannerControls|null>(null),receiptScanLockRef=useRef(false);
  const productVideoRef=useRef<HTMLVideoElement|null>(null),productStreamRef=useRef<MediaStream|null>(null);
  const [showEventScanner,setShowEventScanner]=useState(false),[eventScannerError,setEventScannerError]=useState(""),[eventScanStatus,setEventScanStatus]=useState(""),[eventManualCode,setEventManualCode]=useState(""),[eventScanHistory,setEventScanHistory]=useState<EventScanRecord[]>([]);
  const [eventScanMode,setEventScanMode]=useState<"save"|"redeem">("save"),[eventPersonName,setEventPersonName]=useState(""),[duplicateEvent,setDuplicateEvent]=useState<EventScanRecord|null>(null),[eventSwipedId,setEventSwipedId]=useState<string|null>(null);
  const [restaurantLayout,setRestaurantLayout]=useState<RestaurantLayout|null>(null),[restaurantLayoutDraft,setRestaurantLayoutDraft]=useState<RestaurantLayout|null>(null);
  const [restaurantOrders,setRestaurantOrders]=useState<RestaurantOrder[]>([]),[restaurantLoading,setRestaurantLoading]=useState(false),[restaurantError,setRestaurantError]=useState("");
  const [restaurantReservations,setRestaurantReservations]=useState<RestaurantReservation[]>([]),[restaurantPayments,setRestaurantPayments]=useState<RestaurantPayment[]>([]),[restaurantPaidByTable,setRestaurantPaidByTable]=useState<Record<string,number>>({});
  const [restaurantDevices,setRestaurantDevices]=useState<RestaurantDevice[]>([]),[restaurantAudit,setRestaurantAudit]=useState<RestaurantAudit[]>([]),[restaurantCashbook,setRestaurantCashbook]=useState<RestaurantCashbook[]>([]),[restaurantShifts,setRestaurantShifts]=useState<RestaurantShift[]>([]),[restaurantSettings,setRestaurantSettings]=useState<RestaurantSettings>({});
  const [restaurantLayoutUpdatedAt,setRestaurantLayoutUpdatedAt]=useState(0),[restaurantOnline,setRestaurantOnline]=useState(true),[restaurantDeviceLocked,setRestaurantDeviceLocked]=useState(false),[restaurantOfflineQueue,setRestaurantOfflineQueue]=useState<Array<{id:string;action:string;data:Record<string,unknown>;createdAt:number}>>([]);
  const [restaurantEditing,setRestaurantEditing]=useState(false),[restaurantSelectedElement,setRestaurantSelectedElement]=useState<string|null>(null),[restaurantSelectedTable,setRestaurantSelectedTable]=useState<string|null>(null);
  const [restaurantDraftItems,setRestaurantDraftItems]=useState<RestaurantOrderItem[]>([]),[restaurantOrderSearch,setRestaurantOrderSearch]=useState(""),[restaurantOrderNote,setRestaurantOrderNote]=useState("");
  const [restaurantOrderType,setRestaurantOrderType]=useState<"dine_in"|"takeaway"|"delivery">("dine_in"),[restaurantGuestCount,setRestaurantGuestCount]=useState(1),[restaurantDraftCourse,setRestaurantDraftCourse]=useState<RestaurantCourse>("main"),[restaurantDraftGuest,setRestaurantDraftGuest]=useState(0),[restaurantDraftModifier,setRestaurantDraftModifier]=useState("");
  const [restaurantTip,setRestaurantTip]=useState(""),[restaurantSplitMode,setRestaurantSplitMode]=useState<"full"|"items"|"person"|"amount">("full"),[restaurantSplitAmount,setRestaurantSplitAmount]=useState(""),[restaurantSplitLines,setRestaurantSplitLines]=useState<string[]>([]),[restaurantSplitGuest,setRestaurantSplitGuest]=useState(1),[restaurantTransferTarget,setRestaurantTransferTarget]=useState("");
  const [showRestaurantTools,setShowRestaurantTools]=useState(false),[restaurantToolsTab,setRestaurantToolsTab]=useState<"kitchen"|"reservations"|"system"|"cashbook"|"audit">("kitchen"),[showPickupMonitor,setShowPickupMonitor]=useState(false),[restaurantKitchenPrintOrder,setRestaurantKitchenPrintOrder]=useState<RestaurantOrder|null>(null);
  const [reservationDraft,setReservationDraft]=useState({guestName:"",guestCount:"2",reservationAt:"",phone:"",note:"",tableId:""}),[cashbookDraft,setCashbookDraft]=useState({kind:"deposit" as "deposit"|"withdrawal",amount:"",reason:""}),[shiftCash,setShiftCash]=useState(""),[managerPinDraft,setManagerPinDraft]=useState("");
  const [restaurantPayMode,setRestaurantPayMode]=useState<null|"Bar"|"Karte">(null),[restaurantCash,setRestaurantCash]=useState("");
  const [showRestaurantProduct,setShowRestaurantProduct]=useState(false),[restaurantProductDraft,setRestaurantProductDraft]=useState({name:"",price:"",category:"Speisen",icon:"🍽️",ingredients:"",allergens:"",purchaseCost:""});
  const [restaurantScanActive,setRestaurantScanActive]=useState(false),[restaurantScanPoints,setRestaurantScanPoints]=useState<RestaurantScanPoint[]>([]),[restaurantScanAngle,setRestaurantScanAngle]=useState(0),[restaurantScanMessage,setRestaurantScanMessage]=useState("");
  const [showTrueRoomScan,setShowTrueRoomScan]=useState(false),[trueRoomScanSession,setTrueRoomScanSession]=useState<TrueRoomScanSession|null>(null),[trueRoomScanMessage,setTrueRoomScanMessage]=useState(""),[trueRoomScanBusy,setTrueRoomScanBusy]=useState(false);
  const [showOpsCenter,setShowOpsCenter]=useState(false),[opsTab,setOpsTab]=useState<"overview"|"setup"|"backups"|"trash"|"notifications"|"system">("overview");
  const [opsLoading,setOpsLoading]=useState(false),[opsError,setOpsError]=useState(""),[opsOnboarding,setOpsOnboarding]=useState<OpsOnboarding>({}),[opsPayload,setOpsPayload]=useState<OpsPayload>({});
  const [opsBackups,setOpsBackups]=useState<OpsBackup[]>([]),[opsTrash,setOpsTrash]=useState<OpsTrash[]>([]),[opsNotifications,setOpsNotifications]=useState<OpsNotification[]>([]),[opsChecks,setOpsChecks]=useState<OpsCheck[]>([]);
  const [browserOnline,setBrowserOnline]=useState(true),[testMode,setTestMode]=useState(false),[opsSetupStep,setOpsSetupStep]=useState(0);
  const [opsSetupStoreName,setOpsSetupStoreName]=useState(""),[opsSetupDefaultStore,setOpsSetupDefaultStore]=useState("Supermarkt");
  const [opsPrinterDraft,setOpsPrinterDraft]=useState({customerPrinter:"Browser-Drucker",kitchenPrinter:"Küchendrucker",barPrinter:"Bar-Drucker",printMode:"browser" as "browser"|"disabled"});
  const [opsRestoreBusy,setOpsRestoreBusy]=useState<string|null>(null),[opsBackupLabel,setOpsBackupLabel]=useState("");


  const eventVideoRef=useRef<HTMLVideoElement|null>(null),eventScannerControlsRef=useRef<IScannerControls|null>(null),eventScanLockRef=useRef(false),eventNativeDetectorRef=useRef<any>(null),eventNativeFrameRef=useRef<number|null>(null),eventNativeBusyRef=useRef(false),eventLastScanRef=useRef<{code:string;at:number}>({code:"",at:0});
  const eventHistoryRef=useRef<EventScanRecord[]>([]),eventModeRef=useRef<"save"|"redeem">("save"),eventPersonNameRef=useRef(""),eventIgnoreRef=useRef<{code:string;until:number}>({code:"",until:0}),eventSwipeStartRef=useRef<{id:string;x:number}|null>(null),eventAudioRef=useRef<AudioContext|null>(null);
  const restaurantCanvasRef=useRef<HTMLDivElement|null>(null),restaurantDragRef=useRef<{id:string;startX:number;startY:number;origX:number;origY:number}|null>(null);
  const restaurantScanVideoRef=useRef<HTMLVideoElement|null>(null),restaurantScanStreamRef=useRef<MediaStream|null>(null),restaurantPollRef=useRef<number|null>(null),restaurantUnreadRef=useRef(0);
  const trueRoomScanPollRef=useRef<number|null>(null),trueRoomScanApplyingRef=useRef(false);
  const restaurantDeviceIdRef=useRef<string>("");
  const restaurantOfflineFlushRef=useRef(false);
  const opsSetupAutoOpenedRef=useRef(false);


  useEffect(()=>{eventHistoryRef.current=eventScanHistory},[eventScanHistory]);
  useEffect(()=>{eventModeRef.current=eventScanMode},[eventScanMode]);
  useEffect(()=>{eventPersonNameRef.current=eventPersonName},[eventPersonName]);


  const accountSaveTimerRef=useRef<number|null>(null),accountPollTimerRef=useRef<number|null>(null),lastRemoteStateRef=useRef(0),skipNextAccountSaveRef=useRef(false),localAccountSavePendingRef=useRef(false);
  const customerPollBusyRef=useRef(false),customerPushTimerRef=useRef<number|null>(null),customerSenderIntervalRef=useRef<number|null>(null),customerLastPayloadRef=useRef(""),customerLastPushAtRef=useRef(0);

  const emptyAccountState=():AccountState=>({customProducts:[],priceOverrides:{},coupons:[],settings:{storeName:"Mein Supermarkt",logo:"",adVideos:[]},sales:0,transactions:0,stocks:{},customStores:[],receiptHistory:[],eventScanHistory:[]});
  const readLegacyAccountState=():AccountState=>{try{return{customProducts:JSON.parse(localStorage.getItem("kassenspiel-products")||"[]"),priceOverrides:JSON.parse(localStorage.getItem("kassenspiel-price-overrides")||"{}"),coupons:JSON.parse(localStorage.getItem("kassenspiel-coupons")||"[]"),settings:JSON.parse(localStorage.getItem("kassenspiel-settings")||"null")||{storeName:"Mein Supermarkt",logo:"",adVideos:[]},sales:Number(localStorage.getItem("kassenspiel-sales")||0),transactions:Number(localStorage.getItem("kassenspiel-transactions")||0),stocks:JSON.parse(localStorage.getItem("kassenspiel-stocks")||"{}"),customStores:JSON.parse(localStorage.getItem("kassenspiel-custom-stores")||"[]"),receiptHistory:JSON.parse(localStorage.getItem("kassenspiel-receipts")||"[]"),eventScanHistory:JSON.parse(localStorage.getItem("kassenspiel-v16-event-scans")||"[]")}}catch{return emptyAccountState()}};
  const readLocalAccountState=(userId:string):AccountState|null=>{try{const raw=localStorage.getItem(accountStateKey(userId));return raw?JSON.parse(raw):null}catch{return null}};
  const isLegacyLocalUser=(userId:string)=>{if(userId==="global-admin")return true;try{const users=JSON.parse(localStorage.getItem(AUTH_USERS_KEY)||"[]") as AuthUser[];return Array.isArray(users)&&users.some(u=>u.id===userId)}catch{return false}};
  const applyAccountState=(data:Partial<AccountState>|null|undefined)=>{const next={...emptyAccountState(),...(data||{})};setCustomProducts(Array.isArray(next.customProducts)?next.customProducts:[]);setPriceOverrides(next.priceOverrides||{});setCoupons(Array.isArray(next.coupons)?next.coupons:[]);setSettings(next.settings||{storeName:"Mein Supermarkt",logo:""});setStoreDraft((next.settings||{storeName:"Mein Supermarkt"}).storeName||"Mein Supermarkt");setLogoDraft((next.settings||{logo:""}).logo||"");setSales(Number(next.sales)||0);setTransactions(Number(next.transactions)||0);setStocks(next.stocks||{});setCustomStores(Array.isArray(next.customStores)?next.customStores:[]);setReceiptHistory(Array.isArray(next.receiptHistory)?next.receiptHistory:[]);setEventScanHistory(Array.isArray(next.eventScanHistory)?next.eventScanHistory:[])};
  const currentAccountState=():AccountState=>({customProducts,priceOverrides,coupons,settings,sales,transactions,stocks,customStores,receiptHistory,eventScanHistory});
  const applyAuthPayload=(result:any)=>{if(Array.isArray(result.companies))setAuthCompanies(result.companies);if(Array.isArray(result.users))setAuthUsers(result.users)};
  const loadAccountState=async(user:AuthUser)=>{setHydrated(false);localAccountSavePendingRef.current=false;let source:AccountState|null=null;let updatedAt=0;try{const remote=await accountSync("load_state");source=remote.state as AccountState|null;updatedAt=Number(remote.updatedAt)||0}catch{}if(!source){source=readLocalAccountState(user.id)||(isLegacyLocalUser(user.id)?readLegacyAccountState():emptyAccountState());try{const saved=await accountSync("save_state",{state:source});updatedAt=Number(saved.updatedAt)||Date.now()}catch{}}lastRemoteStateRef.current=updatedAt;skipNextAccountSaveRef.current=true;applyAccountState(source);try{localStorage.setItem(accountStateKey(user.id),JSON.stringify(source))}catch{}setHydrated(true)};

  const applyAdPreferences=(result:any)=>setAdPreferences({
    autoProducts:result?.autoProducts!==false,
    media:Array.isArray(result?.media)?result.media:[],
    backgroundMusic:result?.backgroundMusic&&typeof result.backgroundMusic==="object"?result.backgroundMusic:null,
    musicEnabled:result?.musicEnabled===true,
    musicVolume:Number.isFinite(Number(result?.musicVolume))?Math.max(0,Math.min(1,Number(result.musicVolume))):.55,
    updatedAt:Number(result?.updatedAt)||Date.now()
  });
  const loadAdPreferences=async()=>{try{setAdMediaLoading(true);setAdMediaError("");const result=await adMediaSync("get");applyAdPreferences(result)}catch(error){setAdMediaError(error instanceof Error?error.message:"Werbung konnte nicht geladen werden")}finally{setAdMediaLoading(false)}};
  const setAutoProductAds=async(value:boolean)=>{try{setAdMediaError("");const result=await adMediaSync("set_auto_products",{autoProducts:value});applyAdPreferences(result)}catch(error){setAdMediaError(error instanceof Error?error.message:"Einstellung konnte nicht gespeichert werden")}};
  const uploadAdMedia=async(files:FileList|null)=>{
    if(!files?.length)return;
    const picked=Array.from(files).slice(0,Math.max(0,30-adPreferences.media.length));
    if(!picked.length){setAdMediaError("Maximal 30 Werbemedien pro Konto.");return}
    setAdMediaLoading(true);setAdMediaError("");
    try{
      for(const file of picked){
        const isImage=file.type.startsWith("image/"),isVideo=file.type.startsWith("video/");
        if(!isImage&&!isVideo)throw new Error(`${file.name}: Bitte ein Bild oder Video auswählen.`);
        if(file.size>50*1024*1024)throw new Error(`${file.name}: maximal 50 MB.`);
        const prep=await adMediaSync("create_upload",{name:file.name,mime:file.type,size:file.size});
        await uploadAdFileToSignedUrl(prep,file);
        const result=await adMediaSync("register_media",{path:prep.path,name:file.name,mime:file.type,type:isVideo?"video":"image",store:adTargetStore||"Alle"});
        applyAdPreferences(result);
      }
    }catch(error){setAdMediaError(error instanceof Error?error.message:"Upload fehlgeschlagen")}finally{setAdMediaLoading(false)}
  };
  const deleteAdMedia=async(id:string)=>{try{setAdMediaLoading(true);setAdMediaError("");const result=await adMediaSync("delete_media",{id});applyAdPreferences(result)}catch(error){setAdMediaError(error instanceof Error?error.message:"Medium konnte nicht gelöscht werden")}finally{setAdMediaLoading(false)}};
  const openAdManager=()=>{setAdMediaError("");const target=storeType&&storeType!=="Alle"?String(storeType):"Alle";setAdTargetStore(target);setAdMusicStore(target);setShowAdManager(true)};
  const addAdVideoUrl=async()=>{const url=adUrlDraft.trim();if(!url){setAdMediaError("Bitte einen YouTube- oder Video-Link eingeben.");return}try{setAdMediaLoading(true);setAdMediaError("");const result=await adMediaSync("register_url",{url,name:adUrlName.trim()||"Werbevideo",store:adTargetStore||"Alle"});applyAdPreferences(result);setAdUrlDraft("");setAdUrlName("")}catch(error){setAdMediaError(error instanceof Error?error.message:"Video-Link konnte nicht gespeichert werden")}finally{setAdMediaLoading(false)}};
  const patchAdMediaLocal=(id:string,patch:Partial<AdMediaItem>)=>setAdPreferences(current=>({...current,media:current.media.map(item=>item.id===id?{...item,...patch}:item)}));
  const saveAdMediaPatch=async(id:string,patch:Partial<Pick<AdMediaItem,"store"|"durationSeconds"|"playMode"|"volume"|"continueAudio"|"name">>)=>{try{setAdMediaLoading(true);setAdMediaError("");const result=await adMediaSync("update_media",{id,...patch});applyAdPreferences(result)}catch(error){setAdMediaError(error instanceof Error?error.message:"Werbeeinstellung konnte nicht gespeichert werden");void loadAdPreferences()}finally{setAdMediaLoading(false)}};
  const moveAdMedia=async(id:string,direction:-1|1)=>{const index=adPreferences.media.findIndex(item=>item.id===id);const nextIndex=index+direction;if(index<0||nextIndex<0||nextIndex>=adPreferences.media.length)return;const next=[...adPreferences.media];[next[index],next[nextIndex]]=[next[nextIndex],next[index]];setAdPreferences(current=>({...current,media:next}));try{setAdMediaLoading(true);const result=await adMediaSync("set_order",{ids:next.map(item=>item.id)});applyAdPreferences(result)}catch(error){setAdMediaError(error instanceof Error?error.message:"Reihenfolge konnte nicht gespeichert werden");void loadAdPreferences()}finally{setAdMediaLoading(false)}};
  const uploadBackgroundMusic=async(file?:File)=>{if(!file)return;const isAudio=file.type.startsWith("audio/");if(!isAudio){setAdMediaError("Bitte eine MP3-, M4A-, AAC-, WAV- oder OGG-Datei wählen.");return}if(file.size>50*1024*1024){setAdMediaError(`${file.name}: maximal 50 MB.`);return}try{setAdMediaLoading(true);setAdMediaError("");const prep=await adMediaSync("create_upload",{name:file.name,mime:file.type,size:file.size});await uploadAdFileToSignedUrl(prep,file);const result=await adMediaSync("register_music",{path:prep.path,name:file.name,mime:file.type,store:adMusicStore||"Alle"});applyAdPreferences(result)}catch(error){setAdMediaError(error instanceof Error?error.message:"Hintergrundmusik konnte nicht hochgeladen werden")}finally{setAdMediaLoading(false)}};
  const useVideoAsBackgroundAudio=async(item:AdMediaItem)=>{if(item.type!=="video")return;try{setAdMediaLoading(true);setAdMediaError("");const result=await adMediaSync("set_music_from_media",{id:item.id,store:item.store||"Alle"});applyAdPreferences(result)}catch(error){setAdMediaError(error instanceof Error?error.message:"Video-Ton konnte nicht als Hintergrundton gesetzt werden")}finally{setAdMediaLoading(false)}};
  const setBackgroundMusicSettings=async(patch:{enabled?:boolean;volume?:number;store?:string})=>{setAdPreferences(current=>({...current,musicEnabled:patch.enabled??current.musicEnabled,musicVolume:patch.volume??current.musicVolume,backgroundMusic:current.backgroundMusic&&patch.store?{...current.backgroundMusic,store:patch.store}:current.backgroundMusic}));try{setAdMediaError("");const result=await adMediaSync("set_music_settings",patch);applyAdPreferences(result)}catch(error){setAdMediaError(error instanceof Error?error.message:"Musikeinstellung konnte nicht gespeichert werden");void loadAdPreferences()}};
  const deleteBackgroundMusic=async()=>{try{setAdMediaLoading(true);setAdMediaError("");const result=await adMediaSync("delete_music");applyAdPreferences(result)}catch(error){setAdMediaError(error instanceof Error?error.message:"Hintergrundmusik konnte nicht gelöscht werden")}finally{setAdMediaLoading(false)}};


  useEffect(()=>{if(!loggedIn||!currentAuthUser)return;void loadAdPreferences()},[loggedIn,currentAuthUser?.id]);

  useEffect(()=>{
    const update=()=>setBrowserOnline(navigator.onLine);
    update();window.addEventListener("online",update);window.addEventListener("offline",update);
    return()=>{window.removeEventListener("online",update);window.removeEventListener("offline",update)}
  },[]);
  useEffect(()=>{
    if(!currentAuthUser?.id)return;
    try{setTestMode(localStorage.getItem(`kassenspiel-test-mode-${currentAuthUser.id}`)==="1")}catch{setTestMode(false)}
  },[currentAuthUser?.id]);
  useEffect(()=>{
    if(!currentAuthUser?.id)return;
    try{localStorage.setItem(`kassenspiel-test-mode-${currentAuthUser.id}`,testMode?"1":"0")}catch{}
  },[testMode,currentAuthUser?.id]);
  useEffect(()=>{
    if(!loggedIn||!currentAuthUser?.companyId)return;
    let cancelled=false;
    const init=async()=>{
      const result=await loadOpsData(true);
      if(cancelled||!result)return;
      const onboarding=result.onboarding&&typeof result.onboarding==="object"?result.onboarding as OpsOnboarding:{};
      if((currentAuthUser?.role==="superadmin"||currentAuthUser?.role==="company_admin")&&!onboarding.completed&&!opsSetupAutoOpenedRef.current){
        opsSetupAutoOpenedRef.current=true;setOpsTab("setup");setShowOpsCenter(true)
      }
    };
    void init();
    const timer=window.setInterval(()=>void loadOpsData(true),20000);
    return()=>{cancelled=true;window.clearInterval(timer)}
  },[loggedIn,currentAuthUser?.id,currentAuthUser?.companyId,currentAuthUser?.role]);


  useEffect(()=>{let cancelled=false;const init=async()=>{try{const savedCompanies=JSON.parse(localStorage.getItem(AUTH_COMPANIES_KEY)||"[]") as AuthCompany[];let savedUsers=JSON.parse(localStorage.getItem(AUTH_USERS_KEY)||"[]") as AuthUser[];if(!Array.isArray(savedUsers))savedUsers=[];savedUsers=savedUsers.filter(u=>normalizeAuthUsername(u.username)!=="chef"&&u.id!=="global-admin");await accountSync("migrate_legacy",{companies:Array.isArray(savedCompanies)?savedCompanies:[],users:savedUsers});const token=localStorage.getItem(AUTH_SESSION_KEY);if(!token)return;const result=await accountSync("session");if(cancelled)return;applyAuthPayload(result);try{const permissions=await companyAdminSync("get_permissions");if(Array.isArray(permissions.companies))setAuthCompanies(permissions.companies)}catch{}const user=result.user as AuthUser;saveCurrentAuth(user);await loadAccountState(user);if(!cancelled)setLoggedIn(true)}catch{localStorage.removeItem(AUTH_SESSION_KEY)}};void init();const tick=()=>setClock(new Date().toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}));tick();const timer=setInterval(tick,30000);return()=>{cancelled=true;clearInterval(timer)}},[]);

  useEffect(()=>{if(!hydrated||!currentAuthUser)return;const snapshot=currentAccountState();try{localStorage.setItem(accountStateKey(currentAuthUser.id),JSON.stringify(snapshot))}catch{}if(skipNextAccountSaveRef.current){skipNextAccountSaveRef.current=false;return}localAccountSavePendingRef.current=true;if(accountSaveTimerRef.current)window.clearTimeout(accountSaveTimerRef.current);accountSaveTimerRef.current=window.setTimeout(async()=>{try{const saved=await accountSync("save_state",{state:snapshot});lastRemoteStateRef.current=Number(saved.updatedAt)||Date.now()}catch{}finally{localAccountSavePendingRef.current=false}},350);return()=>{if(accountSaveTimerRef.current)window.clearTimeout(accountSaveTimerRef.current)}},[customProducts,priceOverrides,coupons,settings,sales,transactions,stocks,customStores,receiptHistory,eventScanHistory,hydrated,currentAuthUser]);

  useEffect(()=>{if(!loggedIn||!hydrated||!currentAuthUser)return;const poll=async()=>{if(localAccountSavePendingRef.current)return;try{const remote=await accountSync("load_state");const updatedAt=Number(remote.updatedAt)||0;if(remote.state&&updatedAt>lastRemoteStateRef.current){lastRemoteStateRef.current=updatedAt;skipNextAccountSaveRef.current=true;applyAccountState(remote.state as AccountState);try{localStorage.setItem(accountStateKey(currentAuthUser.id),JSON.stringify(remote.state))}catch{}}}catch{}};accountPollTimerRef.current=window.setInterval(()=>void poll(),3000);const onFocus=()=>void poll();window.addEventListener("focus",onFocus);return()=>{if(accountPollTimerRef.current)window.clearInterval(accountPollTimerRef.current);window.removeEventListener("focus",onFocus)}},[loggedIn,hydrated,currentAuthUser]);

  const builtInProducts=[...defaultProducts.map(p=>({...p,storeType:"Supermarkt" as StoreType})),...shopProducts];
  const baseProducts=[...builtInProducts.filter(p=>!customProducts.some(c=>c.id===p.id)),...customProducts.filter(p=>!p.deleted).map(p=>({...p,storeType:p.storeType||"Supermarkt" as StoreType}))];
  const allProducts=baseProducts.map(p=>({...p,price:priceOverrides[String(p.id)]??p.price,stock:stocks[String(p.id)]??p.stock??25}));
  const currentCompany=currentAuthUser?.companyId?authCompanies.find(c=>c.id===currentAuthUser.companyId)||null:null;
  const builtInStoreNames=new Set(storeOptions.map(option=>option.type));
  const companyGrantedCustomStores=(currentCompany?.allowedStores||[]).filter(name=>!builtInStoreNames.has(name)&&!customStores.some(store=>store.type===name)).map(name=>({type:name,icon:"🏪",description:"Eigener Firmenladen"}));
  const allStoreOptions=[...storeOptions,...customStores,...companyGrantedCustomStores];
  const availableStoreOptions=currentAuthUser?.role==="superadmin"?allStoreOptions:allStoreOptions.filter(option=>(currentCompany?.allowedStores||storeOptions.map(item=>item.type)).includes(option.type));
  const adTargetStoreOptions=["Alle",...Array.from(new Set((currentAuthUser?.role==="superadmin"?allStoreOptions:availableStoreOptions).map(option=>String(option.type)).filter(type=>type!=="Alle")))];
  const canCreateCustomStore=currentAuthUser?.role==="superadmin"||currentCompany?.allowCustomStore===true;
  const products=allProducts.filter(p=>storeType==="Alle"||!storeType||p.storeType===storeType);
  const categories=Array.from(new Set(["Alle",...products.map(p=>p.category)]));
  const visibleProducts=useMemo(()=>products.filter(p=>{const q=search.trim().toLowerCase();return(category==="Alle"||p.category===category)&&(!q||p.name.toLowerCase().includes(q)||p.barcode.includes(q))}),[products,category,search]);
  const rawSubtotal=cart.reduce((s,i)=>s+i.price*i.quantity,0),subtotal=Math.max(0,rawSubtotal),tax=subtotal-subtotal/1.19,itemCount=cart.filter(i=>i.price>=0).reduce((s,i)=>s+i.quantity,0),typedPaymentTotal=Number(paymentAmount.replace(",",".")),payableTotal=Number.isFinite(typedPaymentTotal)&&typedPaymentTotal>0?typedPaymentTotal:subtotal,change=Math.max(0,Number(cash.replace(",",".")||0)-payableTotal);
  const todayStart=(()=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()})();
  const todayReceipts=receiptHistory.filter(record=>record.createdAt>=todayStart);
  const todayReceiptSales=Math.round(todayReceipts.reduce((sum,record)=>sum+Number(record.total||0),0)*100)/100;
  const todayReturns=todayReceipts.filter(record=>record.kind==="return").length;
  const todayRestaurantPayments=restaurantPayments.filter(payment=>payment.createdAt>=todayStart);
  const todayRestaurantRevenue=Math.round(todayRestaurantPayments.reduce((sum,payment)=>sum+payment.amount,0)*100)/100;
  const todayTips=Math.round(todayRestaurantPayments.reduce((sum,payment)=>sum+payment.tipAmount,0)*100)/100;
  const todayTopItems=(()=>{
    const counts=new Map<string,number>();
    todayReceipts.forEach(record=>record.items.forEach(item=>{if(item.price>=0)counts.set(item.name,(counts.get(item.name)||0)+Math.abs(item.quantity))}));
    restaurantOrders.forEach(order=>{if(order.createdAt>=todayStart)order.items.forEach(item=>counts.set(item.name,(counts.get(item.name)||0)+item.quantity))});
    return [...counts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5)
  })();
  const lowStockProducts=allProducts.filter(product=>(stocks[String(product.id)]??product.stock??25)<=5&&product.price>=0).slice(0,20);
  const soonReservations=restaurantReservations.filter(reservation=>reservation.status==="reserved"&&reservation.reservationAt>=Date.now()&&reservation.reservationAt<=Date.now()+60*60000);
  const lastOpsBackup=opsBackups[0]||null;
  const generatedOpsNotifications:Array<{id:string;title:string;body:string;level:"info"|"success"|"warning"|"error"}>=[
    ...(!browserOnline?[{id:"generated-offline",title:"Offline-Modus",body:"Keine Internetverbindung. Lokale Kasse bleibt nutzbar; Restaurant-Aktionen werden zwischengespeichert.",level:"error" as const}]:[]),
    ...(testMode?[{id:"generated-test",title:"Testmodus aktiv",body:"Verkäufe und Testbestellungen verändern keinen echten Umsatz oder Lagerbestand.",level:"warning" as const}]:[]),
    ...(restaurantOrders.filter(order=>order.unread).length>0?[{id:"generated-orders",title:`${restaurantOrders.filter(order=>order.unread).length} neue Restaurant-Bestellung${restaurantOrders.filter(order=>order.unread).length===1?"":"en"}`,body:"Im Küchenmonitor warten ungelesene Bestellungen.",level:"warning" as const}]:[]),
    ...(lowStockProducts.length?[{id:"generated-stock",title:`${lowStockProducts.length} Artikel mit niedrigem Bestand`,body:lowStockProducts.slice(0,4).map(product=>product.name).join(", ")+(lowStockProducts.length>4?" …":""),level:"warning" as const}]:[]),
    ...(soonReservations.length?[{id:"generated-res",title:`${soonReservations.length} Reservierung${soonReservations.length===1?"":"en"} in der nächsten Stunde`,body:soonReservations.slice(0,3).map(r=>`${r.guestName} · ${new Date(r.reservationAt).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})}`).join(" · "),level:"info" as const}]:[]),
    ...(!lastOpsBackup?[{id:"generated-backup",title:"Noch kein manuelles/automatisches Backup sichtbar",body:"Das tägliche Server-Backup ist eingerichtet. Du kannst zusätzlich sofort eine Sicherung erstellen.",level:"warning" as const}]:[])
  ];
  const opsUnreadCount=opsNotifications.filter(notification=>!notification.read).length+generatedOpsNotifications.length;
  const openCustomerDisplay=()=>{setRemoteCustomerData(null);setCustomerLiveError("");setCustomerLiveConnected(false);customerLastPayloadRef.current="";setAdSoundEnabled(true);setShowCustomerMode(true);setNotice("Live-Kundenansicht aktiv")};
  const customerModePaid=!!customerFinalReceipt&&cart.length===0&&!payment;
  const customerModeSourceItems=customerModePaid?customerFinalReceipt.items:cart;
  const customerModeItems:CustomerDisplayItem[]=customerModeSourceItems.map((item,index)=>({id:String(item.id)+"-"+index,name:item.name,quantity:item.quantity,unit:item.unit,unitPrice:item.price,total:item.price*item.quantity}));
  if(!customerModePaid&&paymentCoupon)customerModeItems.push({id:"coupon",name:"Coupon: "+paymentCoupon.label,quantity:1,unit:"Code "+paymentCoupon.code,unitPrice:-paymentCoupon.amount,total:-paymentCoupon.amount});
  const customerModeStatus:"idle"|"shopping"|"payment"|"paid"=customerModePaid?"paid":payment?"payment":cart.length?"shopping":"idle";
  const customerModeTotal=customerModePaid?customerFinalReceipt.total:payment?payableTotal:subtotal;
  const customerModePayment:"Bar"|"Karte"|null=customerModePaid?(customerFinalReceipt.payment==="Bar"?"Bar":"Karte"):payment==="cash"?"Bar":payment==="card"?"Karte":null;
  const customerModeGiven=customerModePaid?Number(customerFinalReceipt.given||0):payment==="cash"?Number(cash.replace(",", ".")||0):0;
  const customerModeChange=customerModePaid?Number(customerFinalReceipt.change||0):payment==="cash"?Math.max(0,customerModeGiven-payableTotal):0;
  const customerLiveLogo=(()=>{const value=String(settings.logo||"");return value&&!value.startsWith("data:")&&value.length<12000?value:""})();
  const localCustomerPayload=():CustomerDisplayPayload=>({
    status:customerModeStatus,
    storeName:settings.storeName||"Kassenspiel",
    storeType:String(storeType||""),
    logo:customerLiveLogo,
    items:customerModeItems,
    total:customerModeTotal,
    payment:customerModePayment,
    given:customerModePayment==="Bar"?customerModeGiven:undefined,
    change:customerModePayment==="Bar"?customerModeChange:undefined,
    receiptNumber:customerModePaid?customerFinalReceipt?.number:undefined,
    updatedAt:Date.now()
  });
  useEffect(()=>{
    if(showCustomerMode)return;
    if(!localStorage.getItem(AUTH_SESSION_KEY))return;
    let cancelled=false;
    const push=async(force=false)=>{
      if(cancelled)return;
      const payload=localCustomerPayload();
      const signature=JSON.stringify({...payload,updatedAt:0});
      const now=Date.now();
      if(!force&&signature===customerLastPayloadRef.current&&now-customerLastPushAtRef.current<1500)return;
      try{
        await displaySync("set",{payload});
        if(cancelled)return;
        customerLastPayloadRef.current=signature;
        customerLastPushAtRef.current=now;
      }catch{}
    };
    void push(true);
    customerSenderIntervalRef.current=window.setInterval(()=>void push(false),300);
    return()=>{
      cancelled=true;
      if(customerSenderIntervalRef.current)window.clearInterval(customerSenderIntervalRef.current);
      customerSenderIntervalRef.current=null;
    };
  },[showCustomerMode,cart,subtotal,payment,payableTotal,cash,paymentCoupon,customerFinalReceipt,settings.storeName,settings.logo,storeType]);
  useEffect(()=>{
    if(!showCustomerMode)return;
    if(!localStorage.getItem(AUTH_SESSION_KEY))return;
    let cancelled=false;
    setCustomerLiveConnected(false);
    setCustomerLiveError("");
    const poll=async()=>{
      if(cancelled||customerPollBusyRef.current)return;
      customerPollBusyRef.current=true;
      try{
        const result=await displaySync("get");
        if(cancelled)return;
        if(result?.payload&&typeof result.payload==="object")setRemoteCustomerData(result.payload as CustomerDisplayPayload);
        setCustomerLiveConnected(true);
        setCustomerLiveError("");
      }catch(error){
        if(!cancelled){
          setCustomerLiveConnected(false);
          setCustomerLiveError(error instanceof Error?error.message:"Live-Verbindung unterbrochen");
        }
      }finally{customerPollBusyRef.current=false}
    };
    void poll();
    const timer=window.setInterval(()=>void poll(),350);
    return()=>{cancelled=true;window.clearInterval(timer);customerPollBusyRef.current=false};
  },[showCustomerMode]);
  const customerViewData:CustomerDisplayPayload=remoteCustomerData||{status:"idle",storeName:"Kassenspiel",storeType:"Live-Kundenansicht",logo:"",items:[],total:0,payment:null,updatedAt:0};
  const customerAdStore=String(customerViewData.storeType||"").trim();
  const customerAdIsBuiltIn=storeOptions.some(option=>option.type===customerAdStore)||customerAdStore==="Alle";
  const customerAdProducts=customerAdStore
    ?(customerAdIsBuiltIn
      ?allProducts.filter(product=>customerAdStore==="Alle"||product.storeType===customerAdStore)
      :customProducts
        .filter(product=>!product.deleted&&product.storeType===customerAdStore)
        .map(product=>({...product,price:priceOverrides[String(product.id)]??product.price,stock:stocks[String(product.id)]??product.stock??25})))
      .filter(product=>product.price>=0)
    :[];
  const customerAdProductSlides:CustomerAdSlide[]=adPreferences.autoProducts?[...customerAdProducts]
    .sort((a,b)=>Number(!!b.image)-Number(!!a.image))
    .slice(0,10)
    .map(product=>({kind:"product" as const,id:`product-${product.id}`,name:product.name,price:product.price,image:product.image,icon:product.icon,durationSeconds:8})):[];
  const customerScopedMedia=adPreferences.media.filter(item=>!item.store||item.store==="Alle"||item.store===customerAdStore);
  const customerPersonalMediaSlides:CustomerAdSlide[]=customerScopedMedia
    .map(item=>item.type==="video"
      ?({kind:"video" as const,id:`media-${item.id}`,mediaId:item.id,url:item.url,name:item.name,durationSeconds:Math.max(2,Number(item.durationSeconds)||8),playMode:item.playMode==="full"?"full":"duration",volume:Math.max(0,Math.min(1,Number(item.volume??.65))),continueAudio:item.continueAudio===true})
      :({kind:"image" as const,id:`media-${item.id}`,mediaId:item.id,url:item.url,name:item.name,durationSeconds:Math.max(2,Number(item.durationSeconds)||8)}));
  const customerAdSlides:CustomerAdSlide[]=[...customerPersonalMediaSlides,...customerAdProductSlides];
  const customerAdSlide=customerAdSlides.length?customerAdSlides[customerAdIndex%customerAdSlides.length]:null;
  const persistentAdMedia=customerScopedMedia.find(item=>item.type==="video"&&item.continueAudio===true)||null;
  const currentPersistentVisible=!!(persistentAdMedia&&customerAdSlide?.kind==="video"&&customerAdSlide.mediaId===persistentAdMedia.id);
  const customerBackgroundMusic=adPreferences.backgroundMusic&&(!adPreferences.backgroundMusic.store||adPreferences.backgroundMusic.store==="Alle"||adPreferences.backgroundMusic.store===customerAdStore)?adPreferences.backgroundMusic:null;
  const nextCustomerAd=()=>setCustomerAdIndex(index=>customerAdSlides.length?(index+1)%customerAdSlides.length:0);
  useEffect(()=>{
    if(!showCustomerMode||!customerAdSlide||customerAdSlides.length<=1)return;
    if(customerAdSlide.kind==="video"&&customerAdSlide.playMode==="full"&&!customerAdSlide.continueAudio)return;
    const duration=Math.max(2,Number(customerAdSlide.durationSeconds)||8)*1000;
    const timer=window.setTimeout(nextCustomerAd,duration);
    return()=>window.clearTimeout(timer);
  },[showCustomerMode,customerAdSlide?.id,customerAdIndex,customerAdSlides.length,adPreferences.updatedAt]);
  useEffect(()=>{setCustomerAdIndex(0)},[customerAdStore,adPreferences.updatedAt,currentAuthUser?.id]);

  useEffect(()=>{if(cart.length&&customerFinalReceipt)setCustomerFinalReceipt(null)},[cart.length,customerFinalReceipt]);
  const printReceipts=printSelection.map(id=>receiptHistory.find(record=>record.id===id)).filter((record):record is Receipt=>!!record);
  const measureBase=measuringItem?measureData(measuringItem.baseUnit||measuringItem.unit):null,measureTarget=measureData(`1 ${measureUnit}`),measureValue=Number(measureAmount.replace(",",".")),measurePreview=measuringItem&&measureBase&&measureTarget&&measureBase.group===measureTarget.group&&Number.isFinite(measureValue)&&measureValue>0?Math.round(((measuringItem.basePrice??measuringItem.price)*(measureValue*measureTarget.factor)/(measureBase.amount*measureBase.factor))*100)/100:null;

  const authCompanyName=(companyId:string|null)=>companyId?authCompanies.find(c=>c.id===companyId)?.name||"Unbekannte Firma":"System";
  const canManageAccounts=currentAuthUser?.role==="superadmin"||currentAuthUser?.role==="company_admin";


  const applyOpsData=(result:any)=>{
    const onboarding=result?.onboarding&&typeof result.onboarding==="object"?result.onboarding as OpsOnboarding:{};
    const payload=result?.payload&&typeof result.payload==="object"?result.payload as OpsPayload:{};
    setOpsOnboarding(onboarding);setOpsPayload(payload);
    setOpsBackups(Array.isArray(result?.backups)?result.backups:[]);
    setOpsTrash(Array.isArray(result?.trash)?result.trash:[]);
    setOpsNotifications(Array.isArray(result?.notifications)?result.notifications:[]);
    setOpsSetupStep(Math.max(0,Math.min(5,Number(onboarding.step)||0)));
    setOpsSetupStoreName(settings.storeName||"Mein Laden");
    setOpsSetupDefaultStore(String(payload.defaultStore||storeType||"Supermarkt"));
    setOpsPrinterDraft({
      customerPrinter:String(payload.customerPrinter||"Browser-Drucker"),
      kitchenPrinter:String(payload.kitchenPrinter||"Küchendrucker"),
      barPrinter:String(payload.barPrinter||"Bar-Drucker"),
      printMode:payload.printMode==="disabled"?"disabled":"browser"
    });
  };
  const loadOpsData=async(silent=false)=>{
    if(!currentAuthUser?.companyId)return null;
    try{
      if(!silent)setOpsLoading(true);
      const result=await opsSync("get");
      applyOpsData(result);setOpsError("");
      return result;
    }catch(error){if(!silent)setOpsError(error instanceof Error?error.message:"Systemdaten konnten nicht geladen werden");return null}
    finally{if(!silent)setOpsLoading(false)}
  };
  const openOpsCenter=async(tab:"overview"|"setup"|"backups"|"trash"|"notifications"|"system"="overview")=>{
    setOpsTab(tab);setShowOpsCenter(true);setOpsError("");await loadOpsData(false);
  };
  const saveOpsOnboarding=async(patch:Partial<OpsOnboarding>,step?:number)=>{
    try{
      setOpsLoading(true);setOpsError("");
      const next={...opsOnboarding,...patch,...(step!==undefined?{step}:{}),completed:patch.completed??opsOnboarding.completed};
      const result=await opsSync("save_onboarding",{onboarding:next});
      setOpsOnboarding(result.onboarding||next);if(step!==undefined)setOpsSetupStep(step);
      return result;
    }catch(error){setOpsError(error instanceof Error?error.message:"Einrichtung konnte nicht gespeichert werden");return null}
    finally{setOpsLoading(false)}
  };
  const saveOpsPayload=async(patch:Partial<OpsPayload>)=>{
    if(!canManageAccounts)return null;
    try{
      setOpsLoading(true);setOpsError("");
      const result=await opsSync("save_ops_settings",{patch});
      const next=result?.payload&&typeof result.payload==="object"?result.payload:{...opsPayload,...patch};
      setOpsPayload(next);return result;
    }catch(error){setOpsError(error instanceof Error?error.message:"Systemeinstellung konnte nicht gespeichert werden");return null}
    finally{setOpsLoading(false)}
  };
  const createOpsBackup=async(isAuto=false)=>{
    if(!canManageAccounts)return;
    try{
      setOpsLoading(true);setOpsError("");
      await opsSync("create_backup",{label:opsBackupLabel.trim()||undefined,isAuto});
      setOpsBackupLabel("");await loadOpsData(true);setNotice("Backup gespeichert");
    }catch(error){setOpsError(error instanceof Error?error.message:"Backup konnte nicht erstellt werden")}
    finally{setOpsLoading(false)}
  };
  const restoreOpsBackup=async(id:string)=>{
    if(!canManageAccounts||!window.confirm("Backup wirklich wiederherstellen? Vorher wird automatisch noch eine Sicherheitssicherung erstellt."))return;
    try{
      setOpsRestoreBusy(id);setOpsError("");
      await opsSync("restore_backup",{id});
      const state=await accountSync("load_state").catch(()=>null);
      if(state?.state){lastRemoteStateRef.current=Number(state.updatedAt)||Date.now();skipNextAccountSaveRef.current=true;applyAccountState(state.state as AccountState)}
      await loadOpsData(true);setNotice("Backup wiederhergestellt");
    }catch(error){setOpsError(error instanceof Error?error.message:"Backup konnte nicht wiederhergestellt werden")}
    finally{setOpsRestoreBusy(null)}
  };
  const runOpsSystemCheck=async()=>{
    try{setOpsLoading(true);setOpsError("");const result=await opsSync("system_check");setOpsChecks(Array.isArray(result.checks)?result.checks:[])}
    catch(error){setOpsError(error instanceof Error?error.message:"Systemcheck fehlgeschlagen")}
    finally{setOpsLoading(false)}
  };
  const markOpsNotificationRead=async(id:string)=>{
    setOpsNotifications(current=>current.map(n=>n.id===id?{...n,read:true}:n));
    try{await opsSync("notification_read",{id})}catch{}
  };
  const addOpsTrash=async(entityType:string,entityId:string,label:string,payload:Record<string,unknown>,storeName?:string)=>{
    try{await opsSync("trash_add",{entityType,entityId,label,payload,storeName:storeName||storeType||""});await loadOpsData(true);return true}catch{return false}
  };
  const trashCustomProduct=async(product:Product)=>{
    if(!window.confirm(`${product.name} wirklich in den Papierkorb verschieben?`))return;
    const ok=await addOpsTrash("product",String(product.id),product.name,{product},product.storeType);
    if(!ok){setNotice("Artikel konnte nicht in den Papierkorb verschoben werden");return}
    setCustomProducts(current=>[...current.filter(item=>item.id!==product.id),...(builtInProducts.some(item=>item.id===product.id)?[{...product,deleted:true}]:[])]);
    setPriceOverrides(current=>{const next={...current};delete next[String(product.id)];return next});
    setCart(current=>current.filter(item=>item.id!==product.id));setEditingProduct(null);
    setNotice(`${product.name} in den Papierkorb verschoben`);
  };
  const restoreOpsTrash=async(item:OpsTrash)=>{
    try{
      setOpsRestoreBusy(item.id);setOpsError("");
      if(item.entityType==="product"){
        const product=(item.payload as any)?.product as Product|undefined;
        if(!product)throw new Error("Produktdaten fehlen.");
        setCustomProducts(current=>[...current.filter(p=>p.id!==product.id),{...product,deleted:false}]);
        setStocks(current=>({...current,[String(product.id)]:product.stock??25}));
        setPriceOverrides(current=>({...current,[String(product.id)]:product.price}));
      }else if(item.entityType==="restaurant_element"){
        const element=(item.payload as any)?.element as RestaurantElement|undefined;
        if(!element)throw new Error("Raumelement fehlt.");
        const remote=await restaurantSync("get",{storeName:"Restaurant"});
        const base=(remote.layout&&typeof remote.layout==="object"?structuredClone(remote.layout):defaultRestaurantLayout()) as RestaurantLayout;
        if(!base.elements.some(e=>e.id===element.id))base.elements=[...base.elements,element];
        const saved={...base,updatedAt:Date.now()};
        await restaurantSync("save_layout",{storeName:"Restaurant",payload:saved});
        setRestaurantLayout(saved);
      }
      await opsSync("trash_restore",{id:item.id});await loadOpsData(true);setNotice("Aus Papierkorb wiederhergestellt");
    }catch(error){setOpsError(error instanceof Error?error.message:"Wiederherstellung fehlgeschlagen")}
    finally{setOpsRestoreBusy(null)}
  };
  const deleteOpsTrashForever=async(id:string)=>{
    if(!canManageAccounts||!window.confirm("Endgültig löschen? Das kann nicht rückgängig gemacht werden."))return;
    try{setOpsRestoreBusy(id);await opsSync("trash_delete",{id});await loadOpsData(true)}
    catch(error){setOpsError(error instanceof Error?error.message:"Endgültiges Löschen fehlgeschlagen")}
    finally{setOpsRestoreBusy(null)}
  };
  const finishOpsSetup=async()=>{
    const result=await saveOpsOnboarding({completed:true,brandDone:true,storeDone:true,paymentDone:true,printerDone:true,restaurantDone:true,finishedAt:Date.now()},5);
    if(result){if(canManageAccounts)void createOpsBackup(false);setShowOpsCenter(false);setNotice("Einrichtung abgeschlossen · Kassenspiel 1.0 bereit")}
  };
  const testLogicalPrinter=(name:string,kind:string)=>{
    const popup=window.open("","_blank","width=420,height=640");
    if(!popup){setOpsError("Pop-up wurde blockiert. Bitte Pop-ups für Kassenspiel erlauben.");return}
    const safeName=name.replace(/[<>&"]/g,"");
    popup.document.write(`<!doctype html><html><head><title>Drucktest</title><style>body{font-family:monospace;padding:24px;width:280px}h2{font-size:18px}hr{border:0;border-top:1px dashed #000}.center{text-align:center}</style></head><body><div class="center"><h2>KASSENSPIEL</h2><b>${kind}</b><p>${safeName||"Browser-Drucker"}</p></div><hr/><p>Testdruck erfolgreich vorbereitet.</p><p>${new Date().toLocaleString("de-DE")}</p><hr/><p class="center">Version ${KASSENSPIEL_VERSION}</p><script>window.onload=()=>{window.print();setTimeout(()=>window.close(),800)}<\/script></body></html>`);
    popup.document.close()
  };
  const downloadOpsSnapshot=()=>{
    const payload={version:KASSENSPIEL_VERSION,exportedAt:Date.now(),accountState:currentAccountState(),restaurant:{layout:restaurantLayout,settings:restaurantSettings,reservations:restaurantReservations},ops:{onboarding:opsOnboarding,payload:opsPayload}};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download=`kassenspiel-${KASSENSPIEL_VERSION}-export-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url)
  };


  const visibleManagedUsers=currentAuthUser?.role==="superadmin"?authUsers:authUsers.filter(u=>u.companyId===currentAuthUser?.companyId&&u.role!=="superadmin");
  const saveCurrentAuth=(user:AuthUser|null)=>{setCurrentAuthUser(user);if(user)localStorage.setItem(AUTH_CURRENT_KEY,user.id);else localStorage.removeItem(AUTH_CURRENT_KEY)};
  const logout=async()=>{if(hydrated&&currentAuthUser){try{await accountSync("save_state",{state:currentAccountState()})}catch{}}if(accountSaveTimerRef.current)window.clearTimeout(accountSaveTimerRef.current);if(accountPollTimerRef.current)window.clearInterval(accountPollTimerRef.current);localStorage.removeItem(AUTH_SESSION_KEY);saveCurrentAuth(null);setHydrated(false);setLoggedIn(false);setStoreType(null);setShowOpsCenter(false);opsSetupAutoOpenedRef.current=false;setUsername("");setPassword("");setLoginError("");setAuthView("login")};
  const login=async(e:FormEvent)=>{e.preventDefault();try{const result=await accountSync("login",{username:normalizeAuthUsername(username),password});localStorage.setItem(AUTH_SESSION_KEY,result.token);applyAuthPayload(result);try{const permissions=await companyAdminSync("get_permissions");if(Array.isArray(permissions.companies))setAuthCompanies(permissions.companies)}catch{}const user=result.user as AuthUser;saveCurrentAuth(user);await loadAccountState(user);setLoggedIn(true);setLoginError("");setAuthNotice("")}catch(error){setLoginError(error instanceof Error?error.message:"Benutzername oder Passwort ist falsch.")}};
  const generateCompanyCode=(name:string)=>{const base=(name.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5)||"FIRMA");return`${base}-${Math.floor(1000+Math.random()*9000)}`};
  const registerCompany=async(e:FormEvent)=>{e.preventDefault();const companyName=companySignup.companyName.trim(),displayName=companySignup.displayName.trim(),user=normalizeAuthUsername(companySignup.username),pass=companySignup.password;if(companyName.length<2||displayName.length<2||user.length<3||pass.length<4){setLoginError("Bitte alle Felder ausfüllen. Passwort mindestens 4 Zeichen.");return}try{const result=await accountSync("register_company",{companyName,displayName,username:user,password:pass});setCompanySignup({companyName:"",displayName:"",username:"",password:""});setAuthView("login");setLoginError("");setAuthNotice(`Firmenkonto erstellt · Firmen-Code: ${result.code}`)}catch(error){setLoginError(error instanceof Error?error.message:"Firmenkonto konnte nicht erstellt werden.")}};
  const registerEmployee=async(e:FormEvent)=>{e.preventDefault();const displayName=employeeSignup.displayName.trim(),user=normalizeAuthUsername(employeeSignup.username),pass=employeeSignup.password;if(displayName.length<2||user.length<3||pass.length<4){setLoginError("Bitte alle Felder ausfüllen. Passwort mindestens 4 Zeichen.");return}try{const result=await accountSync("register_employee",{companyCode:normalizeCompanyCode(employeeSignup.companyCode),displayName,username:user,password:pass});setEmployeeSignup({companyCode:"",displayName:"",username:"",password:""});setAuthView("login");setLoginError("");setAuthNotice(`Mitarbeiterkonto für ${result.companyName} erstellt`)}catch(error){setLoginError(error instanceof Error?error.message:"Mitarbeiterkonto konnte nicht erstellt werden.")}};
  const companyStoreChoices=storeOptions.map(option=>({type:option.type,icon:option.icon}));
  const companyPermissionChoices=(company:AuthCompany)=>{
    const built=companyStoreChoices;
    const custom=(company.allowedStores||[]).filter(type=>!storeOptions.some(option=>option.type===type)).map(type=>({type,icon:"🏪"}));
    return [...built,...custom];
  };
  const toggleCompanyDraftStore=(type:string)=>setCompanyDraft(current=>({...current,allowedStores:current.allowedStores.includes(type)?current.allowedStores.filter(item=>item!==type):[...current.allowedStores,type]}));
  const togglePermissionStore=(type:string)=>setCompanyPermissionDraft(current=>({...current,allowedStores:current.allowedStores.includes(type)?current.allowedStores.filter(item=>item!==type):[...current.allowedStores,type]}));
  const createManagedCompany=async(e:FormEvent)=>{e.preventDefault();if(currentAuthUser?.role!=="superadmin")return;try{const result=await companyAdminSync("create_company",companyDraft);applyAuthPayload(result);try{const permissions=await companyAdminSync("get_permissions");if(Array.isArray(permissions.companies))setAuthCompanies(permissions.companies)}catch{}setCompanyDraft({companyName:"",displayName:"",username:"",password:"",allowedStores:["Supermarkt"],customStoreName:"",allowCustomStore:false});setAuthNotice(`Firma erstellt · Firmen-Code: ${result.companyCode}`)}catch(error){setAuthNotice(error instanceof Error?error.message:"Firma konnte nicht erstellt werden.")}};
  const editCompanyPermissions=(company:AuthCompany)=>{setEditingCompanyId(company.id);setCompanyPermissionDraft({allowedStores:Array.isArray(company.allowedStores)?company.allowedStores:[...storeOptions.map(item=>item.type)],allowCustomStore:company.allowCustomStore!==false})};
  const saveCompanyPermissions=async()=>{if(currentAuthUser?.role!=="superadmin"||!editingCompanyId)return;try{const result=await companyAdminSync("update_company_permissions",{companyId:editingCompanyId,...companyPermissionDraft});applyAuthPayload(result);try{const permissions=await companyAdminSync("get_permissions");if(Array.isArray(permissions.companies))setAuthCompanies(permissions.companies)}catch{}setEditingCompanyId(null);setAuthNotice("Firmenrechte gespeichert")}catch(error){setAuthNotice(error instanceof Error?error.message:"Firmenrechte konnten nicht gespeichert werden.")}};
  const createManagedAccount=async(e:FormEvent)=>{e.preventDefault();if(!currentAuthUser||!canManageAccounts)return;const companyId=currentAuthUser.role==="superadmin"?accountDraft.companyId:currentAuthUser.companyId||"";const role:AuthRole=currentAuthUser.role==="superadmin"?(accountDraft.role==="company_admin"?"company_admin":"employee"):"employee";const user=normalizeAuthUsername(accountDraft.username),pass=accountDraft.password,displayName=accountDraft.displayName.trim();if(!companyId||displayName.length<2||user.length<3||pass.length<4){setAuthNotice("Bitte Firma, Name, Benutzername und Passwort vollständig eingeben.");return}try{const result=await accountSync("create_user",{companyId,role,username:user,password:pass,displayName});applyAuthPayload(result);setAccountDraft({companyId:"",displayName:"",username:"",password:"",role:"employee"});setAuthNotice("Konto erstellt")}catch(error){setAuthNotice(error instanceof Error?error.message:"Konto konnte nicht erstellt werden.")}};
  const toggleManagedAccount=async(id:string)=>{if(!canManageAccounts||id==="global-admin")return;try{const result=await accountSync("toggle_user",{id});applyAuthPayload(result)}catch(error){setAuthNotice(error instanceof Error?error.message:"Konto konnte nicht geändert werden.")}};
  const deleteManagedAccount=async(id:string)=>{if(!canManageAccounts||id==="global-admin")return;if(!window.confirm("Konto wirklich löschen?"))return;try{const result=await accountSync("delete_user",{id});applyAuthPayload(result)}catch(error){setAuthNotice(error instanceof Error?error.message:"Konto konnte nicht gelöscht werden.")}};
  const resetManagedPassword=async(id:string)=>{if(!canManageAccounts||id==="global-admin")return;const next=window.prompt("Neues Passwort (mindestens 4 Zeichen):","")||"";if(next.length<4)return;try{const result=await accountSync("reset_password",{id,password:next});applyAuthPayload(result);setAuthNotice("Passwort geändert")}catch(error){setAuthNotice(error instanceof Error?error.message:"Passwort konnte nicht geändert werden.")}};
  const ruleCompany=currentAuthUser?.companyId?authCompanies.find(company=>company.id===currentAuthUser.companyId)||null:null;
  const getStoreRule=(store:StoreType|null|undefined,company:AuthCompany|null=ruleCompany)=>normalizeStoreRule(store?company?.storeRules?.[store]:null);
  const activeStoreRule=getStoreRule(storeType);
  const companyForRuleEditor=authCompanies.find(company=>company.id===storeRuleCompanyId)||null;
  const ruleEditorStores=(companyForRuleEditor?.allowedStores?.length?companyForRuleEditor.allowedStores:storeOptions.map(option=>option.type)).filter(store=>store!=="Alle");
  const openStoreRules=()=>{
    const companyId=currentAuthUser?.role==="superadmin"?(currentAuthUser.companyId||authCompanies[0]?.id||""):(currentAuthUser?.companyId||"");
    const company=authCompanies.find(item=>item.id===companyId)||null;
    setStoreRuleCompanyId(companyId);
    setStoreRuleDraft(company?.storeRules||{});
    setStoreRuleNotice("");
    setShowStoreRules(true);
  };
  const selectStoreRuleCompany=(companyId:string)=>{
    const company=authCompanies.find(item=>item.id===companyId)||null;
    setStoreRuleCompanyId(companyId);
    setStoreRuleDraft(company?.storeRules||{});
    setStoreRuleNotice("");
  };
  const updateStoreRuleDraft=(store:string,key:keyof StoreRule,value:boolean)=>setStoreRuleDraft(current=>({...current,[store]:{...normalizeStoreRule(current[store]),[key]:value}}));
  const saveStoreRules=async()=>{
    if(!storeRuleCompanyId){setStoreRuleNotice("Bitte zuerst eine Firma auswählen.");return}
    try{
      setStoreRuleNotice("Wird gespeichert …");
      const result=await companyAdminSync("update_store_rules",{companyId:storeRuleCompanyId,storeRules:storeRuleDraft});
      if(Array.isArray(result.companies)){
        if(currentAuthUser?.role==="superadmin")setAuthCompanies(result.companies);
        else setAuthCompanies(current=>current.map(company=>result.companies.find((next:AuthCompany)=>next.id===company.id)||company));
      }
      setStoreRuleNotice("Laden-Regeln gespeichert ✓");
    }catch(error){setStoreRuleNotice(error instanceof Error?error.message:"Laden-Regeln konnten nicht gespeichert werden.")}
  };

  const storeRulesModal=showStoreRules&&canManageAccounts?<div className="modal-backdrop store-rules-backdrop"><section className="store-rules-modal">
    <button className="modal-close" onClick={()=>setShowStoreRules(false)}>×</button>
    <span className="modal-kicker">ADMIN · LADEN-REGELN</span>
    <h2>Zahlung & Bon pro Laden</h2>
    <p>Hier entscheidet der Admin für jeden Laden getrennt, ob Kartenzahlung erlaubt ist und welche Codes auf dem Kassenbon erscheinen.</p>
    {currentAuthUser?.role==="superadmin"?<label className="store-rule-company">Firma<select value={storeRuleCompanyId} onChange={e=>selectStoreRuleCompany(e.target.value)}><option value="">Firma auswählen …</option>{authCompanies.map(company=><option key={company.id} value={company.id}>{company.name} · {company.code}</option>)}</select></label>:<div className="store-rule-company-static"><small>Firma</small><strong>{companyForRuleEditor?.name||authCompanyName(currentAuthUser?.companyId||null)}</strong></div>}
    {companyForRuleEditor?<div className="store-rule-list">{ruleEditorStores.map(store=>{const rule=normalizeStoreRule(storeRuleDraft[store]);return <article key={store}><div className="store-rule-title"><span>{storeOptions.find(option=>option.type===store)?.icon||"🏪"}</span><div><strong>{store}</strong><small>Regeln gelten für alle Mitarbeiter dieser Firma.</small></div></div><div className="store-rule-toggles">
      <label><input type="checkbox" checked={rule.cardPayment} onChange={e=>updateStoreRuleDraft(store,"cardPayment",e.target.checked)}/><span>💳 Kartenzahlung erlauben</span></label>
      <label><input type="checkbox" checked={rule.receiptBarcode} onChange={e=>updateStoreRuleDraft(store,"receiptBarcode",e.target.checked)}/><span>▥ Barcode auf Bon</span></label>
      <label><input type="checkbox" checked={rule.receiptQr} onChange={e=>updateStoreRuleDraft(store,"receiptQr",e.target.checked)}/><span>▦ QR-Code auf Bon</span></label>
    </div></article>})}</div>:<div className="auth-empty">Bitte eine Firma auswählen.</div>}
    {storeRuleNotice&&<p className="store-rule-notice">{storeRuleNotice}</p>}
    <button className="save-form" disabled={!companyForRuleEditor} onClick={()=>void saveStoreRules()}>Laden-Regeln speichern</button>
  </section></div>:null;
  const customerReceiptSharePayload=(record:Receipt)=>({
    id:record.id,number:record.number,barcode:record.barcode,kind:record.kind,storeType:record.storeType,date:record.date,createdAt:record.createdAt,
    items:record.items.map(item=>({id:item.id,name:item.name,price:item.price,quantity:item.quantity,unit:item.unit,category:item.category,barcode:item.barcode})),
    total:record.total,tax:record.tax,payment:record.payment,given:record.given,change:record.change,note:record.note,originalNumber:record.originalNumber
  });
  const openCustomerReceiptQr=async(record:Receipt)=>{
    try{
      setCustomerReceiptQrLoading(true);setCustomerReceiptQrError("");
      const result=await publicReceiptSync("create_share",{receipt:customerReceiptSharePayload(record),storeName:settings.storeName||record.storeType||"Kassenspiel"});
      const token=String(result.token||"");
      if(!token)throw new Error("Kunden-QR konnte nicht erstellt werden.");
      const url=`${window.location.origin}/bon/${encodeURIComponent(token)}`;
      setCustomerReceiptQr({receipt:record,url,token});
    }catch(error){setCustomerReceiptQrError(error instanceof Error?error.message:"Kunden-QR konnte nicht erstellt werden")}finally{setCustomerReceiptQrLoading(false)}
  };
  const closeCustomerReceiptQr=()=>{setCustomerReceiptQr(null);setCustomerReceiptQrError("")};

  const persistReceipt=(record:Receipt)=>{setReceiptHistory(current=>[record,...current.filter(r=>r.id!==record.id)].sort((a,b)=>b.createdAt-a.createdAt))};
  const beep=()=>{try{const AudioContextClass=window.AudioContext||(window as typeof window&{webkitAudioContext:typeof AudioContext}).webkitAudioContext;const context=new AudioContextClass(),oscillator=context.createOscillator(),gain=context.createGain();oscillator.type="sine";oscillator.frequency.value=1050;gain.gain.setValueAtTime(.16,context.currentTime);gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+.12);oscillator.connect(gain);gain.connect(context.destination);oscillator.start();oscillator.stop(context.currentTime+.12)}catch{}};
  const addProduct=(product:Product)=>{setCart(c=>{const found=c.find(i=>i.id===product.id);return found?c.map(i=>i.id===product.id?{...i,quantity:i.quantity+1}:i):[...c,{...product,quantity:1}]});setNotice(`${product.name} hinzugefügt`)};
  const openPayment=(method:"cash"|"card")=>{if(method==="card"&&!getStoreRule(storeType).cardPayment){setNotice("Kartenzahlung ist für diesen Laden vom Admin deaktiviert.");return}setPaymentAmount(subtotal.toFixed(2).replace(".",","));setCash("");setPaymentCouponCode("");setPaymentCoupon(null);setPaymentCouponError("");setPayment(method)};
  const openMeasure=(item:CartItem)=>{const baseUnit=item.baseUnit||item.unit,parsed=measureData(baseUnit);if(!parsed){setNotice("Für diesen Artikel ist keine Gewichts- oder Maßeinheit hinterlegt");return}setMeasuringItem(item);setMeasureAmount(item.measured?String(measureData(item.unit)?.amount||parsed.amount).replace(".",","):String(parsed.amount).replace(".",","));setMeasureUnit(item.measured?(measureData(item.unit)?.unit||parsed.unit):parsed.unit)};
  const saveMeasuredAmount=(e:FormEvent)=>{e.preventDefault();if(!measuringItem)return;const baseUnit=measuringItem.baseUnit||measuringItem.unit,base=measureData(baseUnit),wanted=Number(measureAmount.replace(",",".")),target=measureData(`1 ${measureUnit}`),basePrice=measuringItem.basePrice??measuringItem.price;if(!base||!target||base.group!==target.group||!Number.isFinite(wanted)||wanted<=0){setNotice("Bitte eine gültige Menge eingeben");return}const calculated=Math.round((basePrice*(wanted*target.factor)/(base.amount*base.factor))*100)/100,displayAmount=measureAmount.trim().replace(".",",");setCart(current=>current.map(item=>item.id===measuringItem.id?{...item,price:calculated,quantity:1,unit:`${displayAmount} ${measureUnit}`,basePrice,baseUnit,measured:true}:item));setMeasuringItem(null);setNotice(`${measuringItem.name}: ${displayAmount} ${measureUnit} = ${money(calculated)}`)};
  const applyCouponAtPayment=(coupon:Coupon)=>{const current=Number(paymentAmount.replace(",","."));if(!Number.isFinite(current)||current<=coupon.amount){setPaymentCouponError("Der Coupon ist höher als der aktuelle Zahlbetrag.");return false}setPaymentCoupon(coupon);setPaymentCouponCode(coupon.code);setPaymentAmount((Math.round((current-coupon.amount)*100)/100).toFixed(2).replace(".",","));setPaymentCouponError("");beep();setNotice(`Zeitungscoupon ${coupon.code}: ${money(coupon.amount)} abgezogen`);return true};
  const activatePaymentCoupon=()=>{setPaymentCouponError("");const code=paymentCouponCode.trim(),coupon=coupons.find(c=>c.active&&c.code.toLowerCase()===code.toLowerCase());if(!coupon){setPaymentCouponError("Dieser Zeitungscoupon ist nicht hinterlegt oder nicht aktiv.");return}applyCouponAtPayment(coupon)};
  const openPrintManager=(receiptId?:string)=>{setPrintSelection(receiptId?[receiptId]:[]);setShowPrintManager(true)};
  const togglePrintReceipt=(id:string)=>setPrintSelection(current=>{if(current.includes(id))return current.filter(value=>value!==id);if(current.length>=2){setNotice("Auf ein A4-Blatt passen höchstens zwei verschiedene Bons");return current}return[...current,id]});
  const applyCoupon=(coupon:Coupon)=>{setCart(current=>{const couponId=-coupon.id;if(current.some(item=>item.id===couponId)){setNotice(`Coupon ${coupon.code} wurde bereits benutzt`);return current}const discount:CartItem={id:couponId,name:`Coupon: ${coupon.label}`,price:-coupon.amount,category:"Angebot",icon:"🏷️",unit:`Code ${coupon.code}`,barcode:coupon.code,color:"#fff0cf",quantity:1,storeType:storeType||"Alle"};setNotice(`${coupon.label}: ${money(coupon.amount)} abgezogen`);return[...current,discount]})};
  const changeQuantity=(id:number,delta:number)=>setCart(c=>c.map(i=>i.id===id?{...i,quantity:i.quantity+delta}:i).filter(i=>i.quantity>0));
  const scan=()=>{if(!barcode.trim())return;scanLockRef.current=false;acceptScannedBarcode(barcode.trim(),"checkout")};
  const stopScanner=()=>{scannerControlsRef.current?.stop();scannerControlsRef.current=null;if(videoRef.current?.srcObject){(videoRef.current.srcObject as MediaStream).getTracks().forEach(track=>track.stop());videoRef.current.srcObject=null}setScannerMode(null);setScanSnapStatus("")};
  const acceptScannedBarcode=(value:string,mode:"checkout"|"mde"|"new"|"coupon")=>{if(scanLockRef.current)return;scanLockRef.current=true;const clean=value.trim();setBarcode("");beep();const coupon=coupons.find(c=>c.active&&c.code.toLowerCase()===clean.toLowerCase());if(mode==="coupon"){if(coupon)applyCouponAtPayment(coupon);else setPaymentCouponError("Dieser gescannte Zeitungscoupon ist nicht hinterlegt oder nicht aktiv.");stopScanner();return}const digitalReceipt=receiptHistory.find(r=>r.barcode===clean);if(digitalReceipt){stopScanner();setReceipt(digitalReceipt);setNotice(`Bon ${digitalReceipt.number} digital geöffnet`);return}if(coupon&&(mode==="checkout"||mode==="mde")){stopScanner();setNotice("Zeitungscoupons bitte erst im Bezahlfenster einlösen");return}if(mode==="new"){setNewProduct(p=>({...p,barcode:clean}));setProductError("");stopScanner();setShowProduct(true);setNotice("Barcode erkannt – jetzt Name und Preis eingeben");return}const found=products.find(p=>p.barcode===clean);if(found&&mode==="mde"){stopScanner();setMdeProduct(found);setNotice(`${found.name}: Preis und Lagerbestand geöffnet`)}else if(found){addProduct(found);stopScanner();setNotice(`${found.name} gescannt – Bip!`)}else{setNewProduct(p=>({...p,barcode:clean}));setProductError("");stopScanner();setShowProduct(true);setNotice("Neuer Barcode – bitte Produkt und Preis festlegen")}};
  const startScanner=(mode:"checkout"|"mde"|"new"|"coupon")=>{setScannerError("");setScanSnapStatus("");setBarcode("");scanLockRef.current=false;setScannerMode(mode)};
  useEffect(()=>{if(!scannerMode||!videoRef.current)return;let cancelled=false,nativeTimer=0,nativeBusy=false;const formats=[BarcodeFormat.EAN_13,BarcodeFormat.EAN_8,BarcodeFormat.UPC_A,BarcodeFormat.UPC_E,BarcodeFormat.CODE_128,BarcodeFormat.CODE_39,BarcodeFormat.ITF];const hints=new Map();hints.set(DecodeHintType.TRY_HARDER,true);hints.set(DecodeHintType.ALSO_INVERTED,true);hints.set(DecodeHintType.POSSIBLE_FORMATS,formats);const reader=new BrowserMultiFormatOneDReader(hints,{delayBetweenScanAttempts:8,delayBetweenScanSuccess:70});const NativeDetector=(window as typeof window&{BarcodeDetector?:NativeBarcodeDetectorConstructor}).BarcodeDetector;const detector=NativeDetector?new NativeDetector({formats:["ean_13","ean_8","upc_a","upc_e","code_128","code_39","itf"]}):null;const scanNative=async()=>{const video=videoRef.current;if(cancelled||nativeBusy||scanLockRef.current||!detector||!video||video.readyState<2)return;nativeBusy=true;try{const direct=await detector.detect(video);if(direct[0]?.rawValue){acceptScannedBarcode(direct[0].rawValue,scannerMode);return}for(const candidate of barcodeCandidates(video).slice(1,4)){const detected=await detector.detect(candidate);if(detected[0]?.rawValue){acceptScannedBarcode(detected[0].rawValue,scannerMode);return}}}catch{}finally{nativeBusy=false}};reader.decodeFromConstraints({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:60}}},videoRef.current,(result,_error,controls)=>{scannerControlsRef.current=controls;if(result&&!scanLockRef.current)acceptScannedBarcode(result.getText(),scannerMode)}).then(async controls=>{if(cancelled){controls.stop();return}scannerControlsRef.current=controls;const stream=videoRef.current?.srcObject as MediaStream|null;const track=stream?.getVideoTracks()[0];if(track){try{const capabilities=track.getCapabilities() as MediaTrackCapabilities&{zoom?:{min:number;max:number;step:number}};const advanced:Record<string,unknown>[]=[{focusMode:"continuous"},{exposureMode:"continuous"}];if(capabilities.zoom)advanced.push({zoom:Math.min(capabilities.zoom.max,Math.max(capabilities.zoom.min,1.25))});await track.applyConstraints({advanced:advanced as MediaTrackConstraintSet[]})}catch{}}nativeTimer=window.setInterval(scanNative,70);setScanSnapStatus(detector?"Mehrfach-Erkennung aktiv – Barcode wird automatisch gesucht …":"Barcode wird automatisch gesucht …")}).catch(()=>{if(!cancelled)setScannerError("Kamera konnte nicht gestartet werden. Bitte Kamerazugriff erlauben und die Seite neu öffnen.")});return()=>{cancelled=true;if(nativeTimer)window.clearInterval(nativeTimer);scannerControlsRef.current?.stop();scannerControlsRef.current=null}},[scannerMode]);
  const recognizeCurrentFrame=async()=>{const video=videoRef.current;if(!video||!scannerMode||video.readyState<2){setScanSnapStatus("Kamerabild ist noch nicht bereit.");return}setScanSnapStatus("Barcode wird gerade, gedreht und kontrastverstärkt geprüft …");const candidates=barcodeCandidates(video),NativeDetector=(window as typeof window&{BarcodeDetector?:NativeBarcodeDetectorConstructor}).BarcodeDetector;if(NativeDetector){try{const detector=new NativeDetector({formats:["ean_13","ean_8","upc_a","upc_e","code_128","code_39","itf"]});for(const candidate of candidates){const detected=await detector.detect(candidate);if(detected[0]?.rawValue){acceptScannedBarcode(detected[0].rawValue,scannerMode);return}}}catch{}}const hints=new Map();hints.set(DecodeHintType.TRY_HARDER,true);hints.set(DecodeHintType.ALSO_INVERTED,true);hints.set(DecodeHintType.POSSIBLE_FORMATS,[BarcodeFormat.EAN_13,BarcodeFormat.EAN_8,BarcodeFormat.UPC_A,BarcodeFormat.UPC_E,BarcodeFormat.CODE_128,BarcodeFormat.CODE_39,BarcodeFormat.ITF]);const stillReader=new BrowserMultiFormatOneDReader(hints);for(const candidate of candidates){try{const result=stillReader.decodeFromCanvas(candidate);acceptScannedBarcode(result.getText(),scannerMode);return}catch{}}setScanSnapStatus("Noch nicht erkannt: helle Spiegelung vermeiden und den Barcode kurz ruhig halten.")};
  const normalizeReceiptCode=(raw:string)=>raw.trim().replace(/^KSBON:/i,"").trim();
  const stopReceiptScanner=()=>{receiptScannerControlsRef.current?.stop();receiptScannerControlsRef.current=null;if(receiptVideoRef.current?.srcObject){(receiptVideoRef.current.srcObject as MediaStream).getTracks().forEach(track=>track.stop());receiptVideoRef.current.srcObject=null}receiptScanLockRef.current=false;setShowReceiptScanner(false);setReceiptScannerError("");setReceiptManualCode("")};
  const acceptReceiptScan=(raw:string)=>{
    if(receiptScanLockRef.current)return;
    const code=normalizeReceiptCode(raw);
    if(!code)return;
    const found=receiptHistory.find(record=>record.barcode===code||record.number===code);
    if(!found){setReceiptScannerError("Kein Bon mit diesem Barcode/QR-Code gefunden.");return}
    receiptScanLockRef.current=true;beep();setReceipt(found);setNotice(`Bon ${found.number} per QR/Barcode geöffnet`);stopReceiptScanner();
  };
  const openReceiptScanner=()=>{receiptScanLockRef.current=false;setReceiptScannerError("");setReceiptManualCode("");setShowReceiptScanner(true)};
  useEffect(()=>{
    if(!showReceiptScanner||!receiptVideoRef.current)return;
    let cancelled=false;
    const video=receiptVideoRef.current;
    const hints=new Map();
    hints.set(DecodeHintType.TRY_HARDER,true);
    hints.set(DecodeHintType.POSSIBLE_FORMATS,[BarcodeFormat.QR_CODE,BarcodeFormat.CODE_128]);
    const reader=new BrowserMultiFormatReader(hints,{delayBetweenScanAttempts:40,delayBetweenScanSuccess:120});
    reader.decodeFromConstraints({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}}},video,(result,_error,controls)=>{
      receiptScannerControlsRef.current=controls;
      if(result&&!receiptScanLockRef.current)acceptReceiptScan(result.getText());
    }).then(controls=>{if(cancelled){controls.stop();return}receiptScannerControlsRef.current=controls}).catch(()=>{if(!cancelled)setReceiptScannerError("Bon-Scanner konnte die Kamera nicht öffnen. Bitte Kamerazugriff erlauben.")});
    return()=>{cancelled=true;receiptScannerControlsRef.current?.stop();receiptScannerControlsRef.current=null;if(video.srcObject){try{(video.srcObject as MediaStream).getTracks().forEach(track=>track.stop())}catch{}video.srcObject=null}};
  },[showReceiptScanner,receiptHistory]);

  const completePayment=()=>{
    const given=Number(cash.replace(",",".")||0),entered=Number(paymentAmount.replace(",","."));
    if(!cart.length)return;
    if(!Number.isFinite(entered)||entered<=0){setNotice("Bitte einen gültigen Zahlbetrag eingeben");return}
    const paymentTotal=Math.round(entered*100)/100;
    if(payment==="cash"&&given<paymentTotal){setNotice("Der gegebene Betrag ist zu klein");return}
    const now=Date.now(),number=String(now).slice(-8),couponAmount=paymentCoupon?.amount||0,manualBase=paymentTotal+couponAmount,manualDifference=Math.round((manualBase-subtotal)*100)/100;
    const receiptItems:CartItem[]=[...cart];
    if(Math.abs(manualDifference)>=.01)receiptItems.push({id:-now,name:manualDifference<0?"Preisnachlass an der Kasse":"Preisänderung an der Kasse",price:manualDifference,category:"Kassenbetrag",icon:manualDifference<0?"🏷️":"✎",unit:"Manuell eingegeben",barcode:`PRICE-${now}`,color:"#eef3f7",quantity:1,storeType:storeType||"Alle"});
    if(paymentCoupon)receiptItems.push({id:-now-1,name:`Coupon: ${paymentCoupon.label}`,price:-paymentCoupon.amount,category:"Angebot",icon:"🏷️",unit:`Code ${paymentCoupon.code}`,barcode:paymentCoupon.code,color:"#fff0cf",quantity:1,storeType:storeType||"Alle"});
    const paymentTax=paymentTotal-paymentTotal/1.19,notes:string[]=[];
    if(Math.abs(manualDifference)>=.01)notes.push(`Zahlbetrag manuell von ${money(subtotal)} auf ${money(manualBase)} geändert.`);
    if(paymentCoupon)notes.push(`Coupon ${paymentCoupon.code}: ${money(paymentCoupon.amount)} Rabatt.`);
    if(testMode)notes.push("TESTMODUS – nicht gespeichert, kein echter Umsatz/Lagerabgang.");
    const next:Receipt={id:crypto.randomUUID(),barcode:`9${now}`,items:receiptItems,total:paymentTotal,tax:paymentTax,payment:payment==="cash"?"Bar":"Karte",given:payment==="cash"?given:undefined,change:payment==="cash"?given-paymentTotal:undefined,date:new Date(now).toLocaleString("de-DE"),createdAt:now,number,kind:"sale",storeType:storeType||"Alle",note:notes.join(" ")||undefined};
    if(testMode){
      setReceipt(next);setCustomerFinalReceipt(next);setCart([]);setPayment(null);setPaymentAmount("");setPaymentCoupon(null);setPaymentCouponCode("");setCash("");setNotice("TESTMODUS · Verkauf simuliert – nichts gespeichert");return
    }
    persistReceipt(next);setReceipt(next);setCustomerFinalReceipt(next);setSales(v=>v+paymentTotal);setTransactions(v=>v+1);
    setStocks(current=>{const nextStocks={...current};cart.filter(item=>item.id>0).forEach(item=>{nextStocks[String(item.id)]=Math.max(0,(nextStocks[String(item.id)]??item.stock??25)-item.quantity)});return nextStocks});
    setCart([]);setPayment(null);setPaymentAmount("");setPaymentCoupon(null);setPaymentCouponCode("");setCash("");setNotice("Kauf, Preis und Coupon wurden gespeichert")
  };
  const createReturn=(original:Receipt)=>{
    const now=Date.now(),number=String(now).slice(-8),returnedItems=original.items.map(item=>({...item,quantity:-Math.abs(item.quantity)})),total=-Math.abs(original.total);
    const returned:Receipt={id:crypto.randomUUID(),barcode:`8${now}`,items:returnedItems,total,tax:-Math.abs(original.tax),payment:"Rückgabe",date:new Date(now).toLocaleString("de-DE"),createdAt:now,number,kind:"return",storeType:original.storeType,originalNumber:original.number,note:testMode?`TESTMODUS · Rückgabe von Bon ${original.number} – nicht gespeichert`:`Vollständige Rückgabe von Bon ${original.number}`};
    if(testMode){setReceipt(returned);setNotice("TESTMODUS · Rückgabe simuliert – nichts gespeichert");return}
    persistReceipt(returned);setSales(v=>Math.max(0,v+total));setTransactions(v=>v+1);setReceipt(returned);setNotice("Rückgabe verbucht – neuer Rückgabebon erstellt")
  };

  const restaurantStoreName="Restaurant";
  const restaurantSoldOutIds=new Set((restaurantSettings.soldOutProductIds||[]).map(String));
  const restaurantProducts=allProducts.filter(product=>product.storeType==="Restaurant"&&product.price>=0);
  const restaurantUnreadCount=restaurantOrders.filter(order=>order.unread).length;
  const restaurantOrdersFor=(tableId:string)=>restaurantOrders.filter(order=>order.tableId===tableId);
  const restaurantTotalFor=(tableId:string)=>Math.round(restaurantOrdersFor(tableId).reduce((sum,order)=>sum+order.total,0)*100)/100;
  const restaurantDueFor=(tableId:string)=>Math.max(0,Math.round((restaurantTotalFor(tableId)-(restaurantPaidByTable[tableId]||0))*100)/100);
  const restaurantActiveCount=restaurantOrders.length;
  const restaurantOverloaded=Number(restaurantSettings.autoPauseThreshold||0)>0&&restaurantActiveCount>=Number(restaurantSettings.autoPauseThreshold||0);
  const restaurantCourseLabel=(course?:RestaurantCourse)=>course==="starter"?"Vorspeise":course==="dessert"?"Dessert":course==="drinks"?"Getränke":course==="other"?"Sonstiges":"Hauptgang";
  const restaurantOrderTypeLabel=(kind?:string)=>kind==="takeaway"?"Take-away":kind==="delivery"?"Lieferung":"Vor Ort";
  const restaurantTableOpenMinutes=(tableId:string)=>{const rows=restaurantOrdersFor(tableId);if(!rows.length)return 0;return Math.max(0,Math.floor((Date.now()-Math.min(...rows.map(row=>row.createdAt)))/60000))};
  const restaurantUpcomingReservation=(tableId:string)=>restaurantReservations.find(r=>r.tableId===tableId&&r.status==="reserved"&&r.reservationAt>=Date.now()-30*60000&&r.reservationAt<=Date.now()+2*3600000)||null;
  const restaurantStatusFor=(tableId:string)=>{
    const orders=restaurantOrdersFor(tableId);
    if(!orders.length)return "empty";
    if(orders.some(order=>order.status==="new"))return "new";
    if(orders.some(order=>order.status==="preparing"))return "preparing";
    if(orders.some(order=>order.status==="done"))return "done";
    return "open";
  };
  const RESTAURANT_OFFLINE_KEY="kassenspiel-restaurant-offline-v1";
  const restaurantQueueableActions=new Set(["create_order","mark_seen","set_status","set_item_status","transfer_table","merge_tables","assign_table","create_reservation","update_reservation","delete_reservation","set_sold_out"]);
  const loadRestaurantOfflineQueue=()=>{try{const raw=localStorage.getItem(RESTAURANT_OFFLINE_KEY);const value=raw?JSON.parse(raw):[];setRestaurantOfflineQueue(Array.isArray(value)?value:[])}catch{setRestaurantOfflineQueue([])}};
  const saveRestaurantOfflineQueue=(queue:Array<{id:string;action:string;data:Record<string,unknown>;createdAt:number}>)=>{setRestaurantOfflineQueue(queue);try{localStorage.setItem(RESTAURANT_OFFLINE_KEY,JSON.stringify(queue))}catch{}};
  const restaurantAction=async(action:string,data:Record<string,unknown>={},queueable=true)=>{
    try{const result=await restaurantSync(action,{storeName:restaurantStoreName,...data});setRestaurantOnline(true);return result}
    catch(error){
      const message=error instanceof Error?error.message:String(error);
      const networkLike=!navigator.onLine||/fetch|network|offline|failed to fetch/i.test(message);
      if(queueable&&networkLike&&restaurantQueueableActions.has(action)){
        const queued={id:crypto.randomUUID(),action,data:{storeName:restaurantStoreName,...data},createdAt:Date.now()};
        const next=[...restaurantOfflineQueue,queued].slice(-150);saveRestaurantOfflineQueue(next);setRestaurantOnline(false);setNotice(`Offline gespeichert · ${next.length} Aktion${next.length===1?"":"en"} warten auf Synchronisierung`);return{ok:true,queued:true};
      }
      throw error;
    }
  };
  const flushRestaurantOfflineQueue=async()=>{
    if(restaurantOfflineFlushRef.current||!navigator.onLine||!restaurantOfflineQueue.length)return;
    restaurantOfflineFlushRef.current=true;let queue=[...restaurantOfflineQueue],done=0;
    try{
      while(queue.length){const item=queue[0];try{await restaurantSync(item.action,item.data);queue=queue.slice(1);done++;saveRestaurantOfflineQueue(queue)}catch{break}}
      if(done){setNotice(`${done} Offline-Aktion${done===1?"":"en"} synchronisiert`);void loadRestaurantState(true)}
    }finally{restaurantOfflineFlushRef.current=false}
  };
  const loadRestaurantState=async(silent=false)=>{
    if(storeType!=="Restaurant"||!currentAuthUser?.companyId)return;
    try{
      if(!silent)setRestaurantLoading(true);
      const result=await restaurantSync("get",{storeName:restaurantStoreName});
      const nextOrders=Array.isArray(result.orders)?result.orders as RestaurantOrder[]:[];
      setRestaurantOrders(nextOrders);setRestaurantReservations(Array.isArray(result.reservations)?result.reservations:[]);setRestaurantPayments(Array.isArray(result.payments)?result.payments:[]);setRestaurantPaidByTable(result.paidByTable&&typeof result.paidByTable==="object"?result.paidByTable:{});setRestaurantDevices(Array.isArray(result.devices)?result.devices:[]);setRestaurantAudit(Array.isArray(result.audit)?result.audit:[]);setRestaurantCashbook(Array.isArray(result.cashbook)?result.cashbook:[]);setRestaurantShifts(Array.isArray(result.shifts)?result.shifts:[]);setRestaurantSettings(result.settings&&typeof result.settings==="object"?result.settings:{});
      if(result.layout&&!restaurantEditing)setRestaurantLayout(result.layout as RestaurantLayout);setRestaurantLayoutUpdatedAt(Number(result.layoutUpdatedAt)||0);
      const unread=nextOrders.filter(order=>order.unread).length;if(unread>restaurantUnreadRef.current&&restaurantUnreadRef.current>=0&&(result.settings?.kitchenSound!==false))beep();restaurantUnreadRef.current=unread;
      setRestaurantError("");setRestaurantOnline(true);
    }catch(error){setRestaurantOnline(false);if(!silent)setRestaurantError(error instanceof Error?error.message:"Restaurant konnte nicht geladen werden")}finally{if(!silent)setRestaurantLoading(false)}
  };
  useEffect(()=>{
    if(!loggedIn||storeType!=="Restaurant"||!currentAuthUser?.companyId)return;
    loadRestaurantOfflineQueue();void loadRestaurantState(false);
    if(!testMode)restaurantPollRef.current=window.setInterval(()=>void loadRestaurantState(true),1200);
    const online=()=>{setRestaurantOnline(true);if(!testMode)void flushRestaurantOfflineQueue()};const offline=()=>setRestaurantOnline(false);window.addEventListener("online",online);window.addEventListener("offline",offline);
    return()=>{if(restaurantPollRef.current)window.clearInterval(restaurantPollRef.current);restaurantPollRef.current=null;window.removeEventListener("online",online);window.removeEventListener("offline",offline)};
  },[loggedIn,storeType,currentAuthUser?.id,currentAuthUser?.companyId,restaurantEditing,testMode]);
  useEffect(()=>{if(storeType==="Restaurant"&&restaurantOfflineQueue.length&&navigator.onLine)void flushRestaurantOfflineQueue()},[restaurantOfflineQueue.length,storeType]);
  useEffect(()=>{
    if(storeType!=="Restaurant"||!currentAuthUser?.companyId)return;
    if(!restaurantDeviceIdRef.current){let id=localStorage.getItem("kassenspiel-restaurant-device-id")||"";if(!id){id=crypto.randomUUID();localStorage.setItem("kassenspiel-restaurant-device-id",id)}restaurantDeviceIdRef.current=id}
    const heartbeat=async()=>{try{const result=await restaurantSync("device_heartbeat",{storeName:restaurantStoreName,deviceId:restaurantDeviceIdRef.current,name:localStorage.getItem("kassenspiel-restaurant-device-name")||(/iPhone|Android/i.test(navigator.userAgent)?"Mobiles Kassengerät":"Kassengerät"),kind:"Kasse",metadata:{platform:navigator.platform||"",userAgent:navigator.userAgent.slice(0,180)}});setRestaurantDeviceLocked(result.locked===true)}catch{}};
    void heartbeat();const timer=window.setInterval(()=>void heartbeat(),10000);return()=>window.clearInterval(timer)
  },[storeType,currentAuthUser?.companyId,currentAuthUser?.id]);

  const defaultRestaurantLayout=():RestaurantLayout=>({width:1000,height:650,mode:"manual",elements:[]});
  const restaurantElementDefaults=(type:RestaurantElementType,index:number):RestaurantElement=>{
    const base={id:crypto.randomUUID(),type,x:80+(index%5)*150,y:90+Math.floor(index/5)*120,w:110,h:85,label:"",shape:"rect" as const};
    if(type==="table")return{...base,label:`Tisch ${index+1}`,number:String(index+1),serviceMode:"all",shape:"round",w:90,h:90};
    if(type==="kitchen")return{...base,label:"Küche",w:220,h:120};
    if(type==="counter")return{...base,label:"Theke",w:200,h:80};
    return{...base,label:"Eingang",w:130,h:55};
  };
  const beginRestaurantManual=()=>{
    setRestaurantLayoutDraft(structuredClone(restaurantLayout||defaultRestaurantLayout()));
    setRestaurantEditing(true);setRestaurantSelectedElement(null);setRestaurantError("");
  };
  const addRestaurantElement=(type:RestaurantElementType)=>{
    setRestaurantLayoutDraft(current=>{
      const next=current?structuredClone(current):defaultRestaurantLayout();
      const count=next.elements.filter(element=>element.type===type).length;
      const element=restaurantElementDefaults(type,count);
      element.x=Math.max(10,Math.min(next.width-element.w,80+(next.elements.length%5)*150));
      element.y=Math.max(10,Math.min(next.height-element.h,90+Math.floor(next.elements.length/5)*120));
      next.elements=[...next.elements,element];
      setRestaurantSelectedElement(element.id);
      return next;
    });
  };
  const updateRestaurantElement=(id:string,patch:Partial<RestaurantElement>)=>setRestaurantLayoutDraft(current=>current?({...current,elements:current.elements.map(element=>element.id===id?{...element,...patch}:element)}):current);
  const deleteRestaurantElement=(id:string)=>{const element=restaurantLayoutDraft?.elements.find(item=>item.id===id);if(element)void addOpsTrash("restaurant_element",element.id,element.label,{element},"Restaurant");setRestaurantLayoutDraft(current=>current?({...current,elements:current.elements.filter(item=>item.id!==id)}):current);setRestaurantSelectedElement(null);setNotice(element?`${element.label} in den Papierkorb verschoben`:"Element entfernt")};
  const onRestaurantElementPointerDown=(event:React.PointerEvent<HTMLButtonElement>,element:RestaurantElement)=>{
    if(!restaurantEditing)return;
    event.preventDefault();event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);
    restaurantDragRef.current={id:element.id,startX:event.clientX,startY:event.clientY,origX:element.x,origY:element.y};setRestaurantSelectedElement(element.id);
  };
  const onRestaurantElementPointerMove=(event:React.PointerEvent<HTMLButtonElement>)=>{
    const drag=restaurantDragRef.current,layout=restaurantLayoutDraft,canvas=restaurantCanvasRef.current;
    if(!drag||!layout||!canvas||drag.id!==event.currentTarget.dataset.id)return;
    const rect=canvas.getBoundingClientRect(),element=layout.elements.find(item=>item.id===drag.id);if(!element)return;
    const dx=(event.clientX-drag.startX)*layout.width/Math.max(1,rect.width),dy=(event.clientY-drag.startY)*layout.height/Math.max(1,rect.height);
    updateRestaurantElement(drag.id,{x:Math.max(0,Math.min(layout.width-element.w,drag.origX+dx)),y:Math.max(0,Math.min(layout.height-element.h,drag.origY+dy))});
  };
  const onRestaurantElementPointerUp=()=>{restaurantDragRef.current=null};
  const saveRestaurantLayout=async()=>{
    if(!restaurantLayoutDraft)return;
    try{
      setRestaurantLoading(true);
      const clean={...restaurantLayoutDraft,updatedAt:Date.now()};
      const saved=await restaurantSync("save_layout",{storeName:restaurantStoreName,payload:clean,expectedUpdatedAt:restaurantLayoutUpdatedAt||0});
      setRestaurantLayoutUpdatedAt(Number(saved.updatedAt)||Date.now());setRestaurantLayout(clean);setRestaurantLayoutDraft(null);setRestaurantEditing(false);setRestaurantSelectedElement(null);setRestaurantError("");setNotice("Restaurant-Raumplan gespeichert");
    }catch(error){setRestaurantError(error instanceof Error?error.message:"Raumplan konnte nicht gespeichert werden")}finally{setRestaurantLoading(false)}
  };

  const normalizeTrueRoomScanLayout=(result:any):RestaurantLayout=>{
    const raw=result?.layout||result;
    if(!raw||typeof raw!=="object")throw new Error("RoomPlan hat keinen Raumplan geliefert.");
    const width=Math.max(500,Math.min(2600,Number(raw.width)||1000));
    const height=Math.max(400,Math.min(2200,Number(raw.height)||650));
    const allowedTypes=new Set<RestaurantElementType>(["table","kitchen","counter","entrance"]);
    const elements=(Array.isArray(raw.elements)?raw.elements:[]).map((item:any,index:number)=>{
      const type=String(item?.type||"") as RestaurantElementType;
      if(!allowedTypes.has(type))return null;
      const w=Math.max(35,Math.min(width,Number(item.w)||90)),h=Math.max(35,Math.min(height,Number(item.h)||90));
      const x=Math.max(0,Math.min(width-w,Number(item.x)||0)),y=Math.max(0,Math.min(height-h,Number(item.y)||0));
      const label=String(item.label||(`${type==="table"?"Tisch":type==="kitchen"?"Küche":type==="counter"?"Theke":"Eingang"} ${index+1}`)).slice(0,80);
      return{
        id:String(item.id||crypto.randomUUID()),type,x,y,w,h,label,
        number:type==="table"?String(item.number||index+1):undefined,
        serviceMode:type==="table"?(["all","food","drinks"].includes(String(item.serviceMode))?item.serviceMode:"all"):undefined,
        shape:type==="table"?(item.shape==="rect"?"rect":"round"):item.shape==="round"?"round":"rect",
        rotation:Number.isFinite(Number(item.rotation))?Number(item.rotation):0,
        confidence:String(item.confidence||"").slice(0,20)||undefined,
        sourceCategory:String(item.sourceCategory||"").slice(0,40)||undefined
      } as RestaurantElement;
    }).filter(Boolean) as RestaurantElement[];
    const surfaces=(Array.isArray(raw.surfaces)?raw.surfaces:[]).map((surface:any,index:number)=>{
      const kind=String(surface?.kind||"wall") as RestaurantSurfaceKind;
      if(!["wall","door","window","opening"].includes(kind))return null;
      return{
        id:String(surface.id||`surface-${index}`),kind,
        x:Math.max(0,Math.min(width,Number(surface.x)||0)),
        y:Math.max(0,Math.min(height,Number(surface.y)||0)),
        length:Math.max(5,Math.min(Math.max(width,height),Number(surface.length)||20)),
        rotation:Number.isFinite(Number(surface.rotation))?Number(surface.rotation):0,
        confidence:String(surface.confidence||"").slice(0,20)||undefined
      } as RestaurantSurface;
    }).filter(Boolean) as RestaurantSurface[];
    return{
      width,height,mode:"roomplan",elements,surfaces,
      roomMeters:raw.roomMeters&&typeof raw.roomMeters==="object"?{width:Math.max(0,Number(raw.roomMeters.width)||0),depth:Math.max(0,Number(raw.roomMeters.depth)||0)}:undefined,
      scanSource:"apple-roomplan",updatedAt:Date.now()
    };
  };
  const stopTrueRoomScanPolling=()=>{if(trueRoomScanPollRef.current){window.clearInterval(trueRoomScanPollRef.current);trueRoomScanPollRef.current=null}};
  const closeTrueRoomScan=async()=>{
    stopTrueRoomScanPolling();
    const session=trueRoomScanSession;
    setShowTrueRoomScan(false);setTrueRoomScanSession(null);setTrueRoomScanMessage("");trueRoomScanApplyingRef.current=false;
    if(session?.id&&session.status!=="ready"&&session.status!=="used"){try{await roomScanSync("cancel_session",{id:session.id})}catch{}}
  };
  const applyTrueRoomScanResult=async(sessionId:string,result:any)=>{
    if(trueRoomScanApplyingRef.current)return;
    trueRoomScanApplyingRef.current=true;
    try{
      setTrueRoomScanBusy(true);setTrueRoomScanMessage("RoomPlan wurde empfangen · echter Grundriss wird übernommen …");
      const clean=normalizeTrueRoomScanLayout(result);
      await restaurantSync("save_layout",{storeName:restaurantStoreName,payload:clean});
      try{await roomScanSync("mark_used",{id:sessionId})}catch{}
      setRestaurantLayout(clean);setRestaurantLayoutDraft(structuredClone(clean));setRestaurantEditing(true);setRestaurantSelectedElement(null);
      setTrueRoomScanMessage(`Fertig · ${clean.elements.filter(element=>element.type==="table").length} Tische, ${clean.surfaces?.filter(surface=>surface.kind==="wall").length||0} Wände erkannt`);
      setNotice("Echter RoomPlan-Raumscan übernommen");
      window.setTimeout(()=>{stopTrueRoomScanPolling();setShowTrueRoomScan(false);setTrueRoomScanSession(null);setTrueRoomScanMessage("");trueRoomScanApplyingRef.current=false},1200);
    }catch(error){trueRoomScanApplyingRef.current=false;setTrueRoomScanMessage(error instanceof Error?error.message:"RoomPlan konnte nicht übernommen werden")}finally{setTrueRoomScanBusy(false)}
  };
  const pollTrueRoomScan=async(sessionId:string)=>{
    try{
      const result=await roomScanSync("get_session",{id:sessionId});
      const status=String(result.status||"waiting");
      setTrueRoomScanSession(current=>current&&current.id===sessionId?{...current,status}:current);
      if(status==="scanning")setTrueRoomScanMessage("iPhone/iPad scannt gerade den Raum … gehe langsam an allen Wänden, Tischen und der Theke vorbei.");
      else if(status==="waiting")setTrueRoomScanMessage("Warte auf das LiDAR-Gerät · QR-Code mit der RoomScan-App öffnen.");
      else if(status==="ready"&&result.result)await applyTrueRoomScanResult(sessionId,result.result);
      else if(status==="expired"){stopTrueRoomScanPolling();setTrueRoomScanMessage("Der Pairing-Code ist abgelaufen. Starte einen neuen echten Raumscan.")}
      else if(status==="cancelled"){stopTrueRoomScanPolling();setTrueRoomScanMessage("Raumscan wurde abgebrochen.")}
    }catch(error){setTrueRoomScanMessage(error instanceof Error?error.message:"RoomScan-Status konnte nicht geladen werden")}
  };
  const startTrueRoomScan=async()=>{
    try{
      setTrueRoomScanBusy(true);setTrueRoomScanMessage("Sicheres Pairing wird erstellt …");setShowTrueRoomScan(true);
      const result=await roomScanSync("create_session",{storeName:restaurantStoreName});
      const nativeLink=String(result.deepLink);
      const deepLink=typeof window!=="undefined"?`${window.location.origin}/roomscan?link=${encodeURIComponent(nativeLink)}&code=${encodeURIComponent(String(result.pairCode||""))}`:nativeLink;
      const session:TrueRoomScanSession={id:String(result.id),pairCode:String(result.pairCode),secret:String(result.secret),deepLink,nativeLink,expiresAt:Number(result.expiresAt)||Date.now()+900000,status:"waiting",companyName:result.companyName,storeName:result.storeName};
      setTrueRoomScanSession(session);setTrueRoomScanMessage("QR-Code mit einem LiDAR-iPhone/iPad öffnen und den Raum vollständig filmen.");
      stopTrueRoomScanPolling();
      trueRoomScanPollRef.current=window.setInterval(()=>void pollTrueRoomScan(session.id),1000);
      void pollTrueRoomScan(session.id);
    }catch(error){setTrueRoomScanMessage(error instanceof Error?error.message:"Echter Raumscan konnte nicht gestartet werden")}finally{setTrueRoomScanBusy(false)}
  };
  useEffect(()=>()=>stopTrueRoomScanPolling(),[]);

  const stopRestaurantScan=()=>{
    if(restaurantScanStreamRef.current){restaurantScanStreamRef.current.getTracks().forEach(track=>track.stop());restaurantScanStreamRef.current=null}
    setRestaurantScanActive(false);
  };
  const startRestaurantScan=async()=>{
    try{
      setRestaurantScanMessage("Kamera wird gestartet …");
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}},audio:false});
      restaurantScanStreamRef.current=stream;setRestaurantScanActive(true);setRestaurantScanPoints([]);setRestaurantScanMessage("Dreh dich langsam durch den Raum. Markiere erkannte Bereiche.");
      window.setTimeout(()=>{if(restaurantScanVideoRef.current){restaurantScanVideoRef.current.srcObject=stream;void restaurantScanVideoRef.current.play().catch(()=>{})}},50);
      const orientation=DeviceOrientationEvent as unknown as {requestPermission?:()=>Promise<string>};
      if(typeof orientation.requestPermission==="function"){try{await orientation.requestPermission()}catch{}}
    }catch(error){setRestaurantScanMessage(error instanceof Error?error.message:"Kamera konnte nicht geöffnet werden")}
  };
  useEffect(()=>{
    if(!restaurantScanActive)return;
    const listener=(event:DeviceOrientationEvent)=>{if(typeof event.alpha==="number")setRestaurantScanAngle(event.alpha)};
    window.addEventListener("deviceorientation",listener);
    return()=>window.removeEventListener("deviceorientation",listener);
  },[restaurantScanActive]);
  const captureRestaurantScanPoint=(type:RestaurantElementType)=>{
    const angle=((restaurantScanAngle%360)+360)%360,index=restaurantScanPoints.filter(point=>point.type===type).length;
    const point:RestaurantScanPoint={id:crypto.randomUUID(),type,angle,label:type==="table"?`Tisch ${index+1}`:type==="kitchen"?"Küche":type==="counter"?"Theke":"Eingang"};
    setRestaurantScanPoints(current=>[...current,point]);
    setRestaurantScanMessage(`${point.label} bei ${Math.round(angle)}° erfasst · weiterdrehen`);
  };
  const createLayoutFromScan=()=>{
    const layout:RestaurantLayout={width:1000,height:650,mode:"scan",elements:[]};
    const cx=layout.width/2,cy=layout.height/2,rx=360,ry=220;
    const points=restaurantScanPoints.length?restaurantScanPoints:[{id:"entry",type:"entrance" as const,angle:180,label:"Eingang"}];
    points.forEach((point,index)=>{
      const rad=(point.angle-90)*Math.PI/180,base=restaurantElementDefaults(point.type,index);
      base.label=point.label;base.x=Math.max(10,Math.min(layout.width-base.w,cx+Math.cos(rad)*rx-base.w/2));base.y=Math.max(10,Math.min(layout.height-base.h,cy+Math.sin(rad)*ry-base.h/2));
      if(base.type==="table"){base.number=String(index+1);base.serviceMode="all"}
      layout.elements.push(base);
    });
    stopRestaurantScan();setRestaurantLayoutDraft(layout);setRestaurantEditing(true);setRestaurantSelectedElement(null);setRestaurantScanMessage("");
  };

  const openRestaurantTable=async(table:RestaurantElement)=>{
    setRestaurantSelectedTable(table.id);setRestaurantDraftItems([]);setRestaurantOrderNote("");setRestaurantPayMode(null);setRestaurantCash("");setRestaurantTip("");setRestaurantSplitMode("full");setRestaurantSplitAmount("");setRestaurantSplitLines([]);setRestaurantTransferTarget("");
    try{await restaurantAction("mark_seen",{tableId:table.id});await loadRestaurantState(true)}catch{}
  };
  const addRestaurantDraftItem=(product:Product)=>setRestaurantDraftItems(current=>{
    if(restaurantSoldOutIds.has(String(product.id))||(stocks[String(product.id)]??product.stock??99)<=0){setRestaurantError(`${product.name} ist ausverkauft.`);return current}
    const modifiers=restaurantDraftModifier.trim()?[restaurantDraftModifier.trim()]:[];
    const found=current.find(item=>item.id===product.id&&item.course===restaurantDraftCourse&&(item.guest||0)===restaurantDraftGuest&&JSON.stringify(item.modifiers||[])===JSON.stringify(modifiers));
    return found?current.map(item=>item.lineId===found.lineId?{...item,quantity:item.quantity+1}:item):[...current,{lineId:crypto.randomUUID(),id:product.id,name:product.name,price:product.price,quantity:1,unit:product.unit,icon:product.icon,image:product.image,course:restaurantDraftCourse,guest:restaurantDraftGuest,modifiers,note:"",itemStatus:"new",allergens:product.allergens||[]}];
  });
  const changeRestaurantDraftQty=(lineId:string,delta:number)=>setRestaurantDraftItems(current=>current.map(item=>item.lineId===lineId?{...item,quantity:Math.max(0,item.quantity+delta)}:item).filter(item=>item.quantity>0));
  const updateRestaurantDraftLine=(lineId:string,patch:Partial<RestaurantOrderItem>)=>setRestaurantDraftItems(current=>current.map(item=>item.lineId===lineId?{...item,...patch}:item));
  const submitRestaurantOrder=async()=>{
    if(!restaurantSelectedTable||!restaurantDraftItems.length||!restaurantLayout)return;
    const table=restaurantLayout.elements.find(element=>element.id===restaurantSelectedTable);if(!table)return;
    try{
      setRestaurantLoading(true);
      if(restaurantOverloaded&&!testMode){setRestaurantError("Bestellannahme ist wegen Überlastung automatisch pausiert. Bitte zuerst offene Bestellungen abarbeiten.");return}
      if(testMode){
        const now=Date.now(),id=`test-${crypto.randomUUID()}`,items=restaurantDraftItems.map(item=>({...item,lineId:item.lineId||crypto.randomUUID()}));
        const total=Math.round(items.reduce((sum,item)=>sum+item.price*item.quantity,0)*100)/100;
        const testOrder:RestaurantOrder={id,tableId:table.id,tableLabel:table.label,items,total,status:"new",note:restaurantOrderNote,createdBy:currentAuthUser?.id,createdByName:currentAuthUser?.displayName,assignedTo:currentAuthUser?.id,assignedToName:currentAuthUser?.displayName,orderType:restaurantOrderType,guestCount:restaurantGuestCount,version:1,createdAt:now,updatedAt:now,unread:false};
        setRestaurantOrders(current=>[...current,testOrder]);setRestaurantPaidByTable(current=>({...current,[table.id]:0}));setRestaurantDraftItems([]);setRestaurantOrderNote("");setRestaurantDraftModifier("");setNotice(`TESTMODUS · ${table.label}: Bestellung nur lokal simuliert`);return
      }
      await restaurantAction("create_order",{tableId:table.id,tableLabel:table.label,items:restaurantDraftItems,note:restaurantOrderNote,orderType:restaurantOrderType,guestCount:restaurantGuestCount});
      setStocks(current=>{const next={...current};restaurantDraftItems.forEach(item=>{next[String(item.id)]=Math.max(0,(next[String(item.id)]??99)-item.quantity)});return next});
      setRestaurantDraftItems([]);setRestaurantOrderNote("");setRestaurantDraftModifier("");setNotice(`${table.label}: Bestellung gesendet`);await loadRestaurantState(true);
    }catch(error){setRestaurantError(error instanceof Error?error.message:"Bestellung konnte nicht gesendet werden")}finally{setRestaurantLoading(false)}
  };
  const setRestaurantOrderStatus=async(orderId:string,status:"viewed"|"preparing"|"done"|"cancelled")=>{
    try{
      const order=restaurantOrders.find(row=>row.id===orderId);
      if(orderId.startsWith("test-")){
        setRestaurantOrders(current=>status==="cancelled"?current.filter(row=>row.id!==orderId):current.map(row=>row.id===orderId?{...row,status,updatedAt:Date.now(),version:(row.version||1)+1}:row));
        setNotice(`TESTMODUS · Status ${status} lokal geändert`);return
      }
      let managerPin="";if(status==="cancelled"&&restaurantSettings.managerPinEnabled&&currentAuthUser?.role==="employee"){managerPin=window.prompt("Manager-PIN für Storno:","")||"";if(!managerPin)return}
      await restaurantAction("set_status",{orderId,status,expectedVersion:order?.version||0,managerPin});
      if(status==="cancelled"&&order){setStocks(current=>{const next={...current};order.items.forEach(item=>{next[String(item.id)]=(next[String(item.id)]??0)+item.quantity});return next})}
      await loadRestaurantState(true)
    }catch(error){setRestaurantError(error instanceof Error?error.message:"Status konnte nicht geändert werden")}
  };
  const setRestaurantItemStatus=async(orderId:string,lineId:string,status:"new"|"preparing"|"done")=>{
    try{
      if(orderId.startsWith("test-")){
        setRestaurantOrders(current=>current.map(order=>order.id===orderId?{...order,items:order.items.map(item=>(item.lineId||String(item.id))===lineId?{...item,itemStatus:status}:item),status:status==="done"&&order.items.every(item=>(item.lineId||String(item.id))===lineId||item.itemStatus==="done")?"done":status==="preparing"?"preparing":order.status,updatedAt:Date.now()}:order));return
      }
      await restaurantAction("set_item_status",{orderId,lineId,status});await loadRestaurantState(true)
    }catch(error){setRestaurantError(error instanceof Error?error.message:"Artikelstatus konnte nicht geändert werden")}
  };
  const transferRestaurantTable=async(mode:"transfer_table"|"merge_tables")=>{if(!restaurantSelectedTable||!restaurantTransferTarget||!restaurantLayout)return;const target=restaurantLayout.elements.find(e=>e.id===restaurantTransferTarget&&e.type==="table");if(!target)return;try{await restaurantAction(mode,{fromTableId:restaurantSelectedTable,toTableId:target.id,toTableLabel:target.label});setRestaurantSelectedTable(target.id);setRestaurantTransferTarget("");setNotice(mode==="merge_tables"?"Tische zusammengelegt":"Bestellung auf anderen Tisch verschoben");await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Tisch konnte nicht verschoben werden")}};
  const takeOverRestaurantTable=async()=>{if(!restaurantSelectedTable)return;try{await restaurantAction("assign_table",{tableId:restaurantSelectedTable,userId:currentAuthUser?.id,userName:currentAuthUser?.displayName});await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Tisch konnte nicht übernommen werden")}};
  const createRestaurantMenuProduct=(event:FormEvent)=>{
    event.preventDefault();const name=restaurantProductDraft.name.trim(),price=Number(restaurantProductDraft.price.replace(",","."));
    if(!name||!Number.isFinite(price)||price<=0){setRestaurantError("Bitte Name und gültigen Preis eingeben.");return}
    const now=Date.now(),base=("29"+String(now).slice(-10)).slice(0,12),digits=base.split("").map(Number),sum=digits.reduce((total,digit,index)=>total+digit*(index%2===0?1:3),0),barcodeValue=base+String((10-(sum%10))%10);
    const product:Product={id:now,name,price,category:restaurantProductDraft.category||"Speisen",icon:restaurantProductDraft.icon||"🍽️",unit:"Stück",barcode:barcodeValue,color:"#eef4f7",storeType:"Restaurant",stock:99,ingredients:restaurantProductDraft.ingredients.split(",").map(x=>x.trim()).filter(Boolean),allergens:restaurantProductDraft.allergens.split(",").map(x=>x.trim()).filter(Boolean),purchaseCost:Number(restaurantProductDraft.purchaseCost.replace(",","."))||undefined};
    setCustomProducts(current=>[...current,product]);setRestaurantProductDraft({name:"",price:"",category:"Speisen",icon:"🍽️",ingredients:"",allergens:"",purchaseCost:""});setShowRestaurantProduct(false);setNotice(`${name} zur Restaurantkarte hinzugefügt`);
  };
  const restaurantSplitSnapshot=()=>{
    if(!restaurantSelectedTable)return[];
    const orders=restaurantOrdersFor(restaurantSelectedTable);
    if(restaurantSplitMode==="items")return orders.flatMap(order=>order.items.filter(item=>restaurantSplitLines.includes(`${order.id}:${item.lineId||item.id}`)).map(item=>({...item,orderId:order.id})));
    if(restaurantSplitMode==="person")return orders.flatMap(order=>order.items.filter(item=>(item.guest||0)===restaurantSplitGuest).map(item=>({...item,orderId:order.id})));
    return orders.flatMap(order=>order.items.map(item=>({...item,orderId:order.id})));
  };
  const restaurantSplitPayAmount=()=>{
    const due=restaurantSelectedTable?restaurantDueFor(restaurantSelectedTable):0;
    if(restaurantSplitMode==="full")return due;
    if(restaurantSplitMode==="amount")return Math.min(due,Math.max(0,Number(restaurantSplitAmount.replace(",","."))||0));
    const snapshot=restaurantSplitSnapshot();return Math.min(due,Math.round(snapshot.reduce((sum:any,item:any)=>sum+Number(item.price||0)*Number(item.quantity||0),0)*100)/100)
  };
  const payRestaurantTable=async()=>{
    if(!restaurantSelectedTable||!restaurantPayMode)return;
    if(restaurantPayMode==="Karte"&&!activeStoreRule.cardPayment){setRestaurantError("Kartenzahlung ist für Restaurant deaktiviert.");return}
    const openOrders=restaurantOrdersFor(restaurantSelectedTable);if(!openOrders.length)return;
    const table=restaurantLayout?.elements.find(element=>element.id===restaurantSelectedTable);if(!table)return;
    const total=restaurantSplitPayAmount(),tip=Math.max(0,Number(restaurantTip.replace(",","."))||0),given=restaurantPayMode==="Bar"?Number(restaurantCash.replace(",","."))||0:total+tip;
    if(total<=0){setRestaurantError("Bitte einen gültigen Teilbetrag oder Artikel auswählen.");return}
    if(restaurantPayMode==="Bar"&&given<total+tip){setRestaurantError("Der gegebene Bargeldbetrag ist zu klein.");return}
    const snapshot=restaurantSplitSnapshot();
    const makeReceipt=(paidTotal:number,change:number,test=false)=>{
      const receiptItems:CartItem[]=(snapshot.length?snapshot:openOrders.flatMap(order=>order.items)).map((item:any,index:number)=>({id:Number(item.id)||-(Date.now()+index),name:item.name,price:Number(item.price)||0,quantity:Number(item.quantity)||1,unit:item.unit||"Stück",icon:item.icon||"🍽️",category:"Restaurant",barcode:String(item.id||index),color:"#eef4f7",image:item.image,storeType:"Restaurant"}));
      if(restaurantSplitMode==="amount")receiptItems.splice(0,receiptItems.length,{id:-Date.now(),name:`Teilzahlung ${table.label}`,price:paidTotal,quantity:1,unit:"Betrag",icon:"€",category:"Restaurant",barcode:String(Date.now()),color:"#eef4f7",storeType:"Restaurant"});
      const now=Date.now(),number=String(now).slice(-8);
      if(tip>0)receiptItems.push({id:-now-1,name:"Trinkgeld",price:tip,quantity:1,unit:"",icon:"♥",category:"Restaurant",barcode:`TIP-${now}`,color:"#fff4d8",storeType:"Restaurant"});
      return {id:crypto.randomUUID(),barcode:`7${now}`,items:receiptItems,total:paidTotal+tip,tax:paidTotal-paidTotal/1.19,payment:restaurantPayMode,given:restaurantPayMode==="Bar"?given:undefined,change:restaurantPayMode==="Bar"?change:undefined,date:new Date(now).toLocaleString("de-DE"),createdAt:now,number,kind:"sale",storeType:"Restaurant",note:`${table.label} · ${restaurantSplitMode==="full"?"Gesamtrechnung":"Teilrechnung"}${tip?` · Trinkgeld ${money(tip)}`:""}${test?" · TESTMODUS – nicht gespeichert":""}`} as Receipt;
    };
    if(testMode){
      if(openOrders.some(order=>!order.id.startsWith("test-"))){setRestaurantError("Im Testmodus können nur Testbestellungen bezahlt werden. Erstelle zuerst eine Testbestellung.");return}
      const change=restaurantPayMode==="Bar"?Math.max(0,Math.round((given-total-tip)*100)/100):0;
      const next=makeReceipt(total,change,true);setReceipt(next);setCustomerFinalReceipt(next);
      setRestaurantPaidByTable(current=>{const paid=(current[restaurantSelectedTable]||0)+total;return{...current,[restaurantSelectedTable]:paid}});
      const remaining=Math.max(0,restaurantDueFor(restaurantSelectedTable)-total);
      if(remaining<=.005)setRestaurantOrders(current=>current.filter(order=>order.tableId!==restaurantSelectedTable||!order.id.startsWith("test-")));
      setRestaurantPayMode(null);setRestaurantCash("");setRestaurantTip("");setRestaurantSplitAmount("");setRestaurantSplitLines([]);setNotice(`TESTMODUS · ${table.label} Zahlung simuliert – nichts gespeichert`);return
    }
    try{
      setRestaurantLoading(true);
      const result=await restaurantSync(restaurantSplitMode==="full"?"pay_table":"pay_split",{storeName:restaurantStoreName,tableId:restaurantSelectedTable,tableLabel:table.label,payment:restaurantPayMode,given,tipAmount:tip,splitMode:restaurantSplitMode,amount:total,snapshot});
      const paidTotal=Number(result.total)||total,change=Number(result.change)||0,next=makeReceipt(paidTotal,change,false);
      persistReceipt(next);setReceipt(next);setCustomerFinalReceipt(next);setSales(value=>value+paidTotal+tip);setTransactions(value=>value+1);setRestaurantPayMode(null);setRestaurantCash("");setRestaurantTip("");setRestaurantSplitAmount("");setRestaurantSplitLines([]);setNotice(`${table.label} bezahlt · ${money(paidTotal)}${tip?` + ${money(tip)} Trinkgeld`:""}`);await loadRestaurantState(true);
    }catch(error){setRestaurantError(error instanceof Error?error.message:"Zahlung konnte nicht abgeschlossen werden")}finally{setRestaurantLoading(false)}
  };
  const createRestaurantReservation=async()=>{const at=reservationDraft.reservationAt?new Date(reservationDraft.reservationAt).getTime():0;if(!reservationDraft.guestName.trim()||!at){setRestaurantError("Reservierung: Name und Uhrzeit fehlen.");return}const table=restaurantLayout?.elements.find(e=>e.id===reservationDraft.tableId);try{await restaurantAction("create_reservation",{guestName:reservationDraft.guestName,guestCount:Number(reservationDraft.guestCount)||2,reservationAt:at,phone:reservationDraft.phone,note:reservationDraft.note,tableId:table?.id||"",tableLabel:table?.label||""});setReservationDraft({guestName:"",guestCount:"2",reservationAt:"",phone:"",note:"",tableId:""});await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Reservierung konnte nicht gespeichert werden")}};
  const updateRestaurantReservation=async(id:string,status:string)=>{try{await restaurantAction("update_reservation",{id,status});await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Reservierung konnte nicht geändert werden")}};
  const deleteRestaurantReservation=async(id:string)=>{try{await restaurantAction("delete_reservation",{id});await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Reservierung konnte nicht gelöscht werden")}};
  const toggleRestaurantSoldOut=async(product:Product)=>{const sold=!restaurantSoldOutIds.has(String(product.id));try{await restaurantAction("set_sold_out",{productId:String(product.id),soldOut:sold});await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Verfügbarkeit konnte nicht geändert werden")}};
  const addRestaurantCashbook=async()=>{const amount=Number(cashbookDraft.amount.replace(",","."))||0;if(amount<=0)return;try{await restaurantSync("cashbook_add",{storeName:restaurantStoreName,kind:cashbookDraft.kind,amount,reason:cashbookDraft.reason});setCashbookDraft({...cashbookDraft,amount:"",reason:""});await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Kassenbuch konnte nicht gespeichert werden")}};
  const openRestaurantShift=async()=>{try{await restaurantSync("shift_open",{storeName:restaurantStoreName,openingCash:Number(shiftCash.replace(",","."))||0});setShiftCash("");await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Schicht konnte nicht geöffnet werden")}};
  const closeRestaurantShift=async(id:string)=>{try{await restaurantSync("shift_close",{storeName:restaurantStoreName,id,closingCash:Number(shiftCash.replace(",","."))||0});setShiftCash("");await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Schicht konnte nicht geschlossen werden")}};
  const saveRestaurantSettings=async(patch:Record<string,unknown>)=>{try{const result=await restaurantSync("save_settings",{storeName:restaurantStoreName,patch});setRestaurantSettings(result.settings||{...restaurantSettings,...patch});await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Restaurant-Einstellungen konnten nicht gespeichert werden")}};
  const saveRestaurantManagerPin=async()=>{try{await restaurantSync("set_manager_pin",{storeName:restaurantStoreName,pin:managerPinDraft});setManagerPinDraft("");setNotice("Manager-PIN gespeichert");await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Manager-PIN konnte nicht gespeichert werden")}};
  const setRestaurantDeviceLock=async(deviceId:string,locked:boolean)=>{try{await restaurantSync("set_device_lock",{storeName:restaurantStoreName,deviceId,locked});await loadRestaurantState(true)}catch(error){setRestaurantError(error instanceof Error?error.message:"Gerät konnte nicht geändert werden")}};
  const renameRestaurantDevice=()=>{const name=window.prompt("Name dieses Geräts",localStorage.getItem("kassenspiel-restaurant-device-name")||"Kassengerät")?.trim();if(name){localStorage.setItem("kassenspiel-restaurant-device-name",name);setNotice(`Gerät heißt jetzt ${name}`)}};
  const exportRestaurantBackup=()=>{const payload={exportedAt:new Date().toISOString(),layout:restaurantLayout,orders:restaurantOrders,reservations:restaurantReservations,payments:restaurantPayments,settings:restaurantSettings,cashbook:restaurantCashbook,shifts:restaurantShifts};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`restaurant-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url)};


  const saveEditedReceipt=()=>{if(!editingReceipt)return;const total=editingReceipt.items.reduce((sum,item)=>sum+item.price*item.quantity,0),tax=total-total/1.19;const updated={...editingReceipt,total,tax};persistReceipt(updated);setEditingReceipt(null);setReceipt(updated);setNotice("Bon wurde geändert und gespeichert")};
  const openProductEditor=(product:Product)=>{setEditingProduct({...product});setEditPrice(String(product.price).replace(".",","))};
  const saveProductPrice=(e:FormEvent)=>{e.preventDefault();if(!editingProduct)return;const price=Number(editPrice.trim().replace(",","."));const product={...editingProduct,name:editingProduct.name.trim(),unit:editingProduct.unit.trim(),category:editingProduct.category.trim(),barcode:editingProduct.barcode.trim(),price};if(!product.name||!product.unit||!product.category||!product.barcode||!editPrice.trim()||!Number.isFinite(price)||price<0||!Number.isFinite(product.stock)||(product.stock??-1)<0){setNotice("Bitte alle Felder gültig ausfüllen.");return}if(allProducts.some(p=>p.id!==product.id&&p.barcode===product.barcode)){setNotice("Dieser Barcode ist bereits vergeben.");return}setCustomProducts(current=>[...current.filter(p=>p.id!==product.id),product]);setPriceOverrides(current=>({...current,[String(product.id)]:price}));setStocks(current=>({...current,[String(product.id)]:product.stock??0}));setCart(current=>current.map(item=>item.id===product.id&&!item.measured?{...item,...product}:item));setEditingProduct(null);setNotice(`${product.name} gespeichert`)};
  const loadEditedProductImage=(file?:File)=>{if(!file)return;if(!file.type.startsWith("image/")){setNotice("Bitte eine Bilddatei auswählen.");return}const id=editingProduct?.id;const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const canvas=document.createElement("canvas"),scale=Math.min(1,720/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));const ctx=canvas.getContext("2d");if(!ctx)return;ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);setEditingProduct(current=>current&&current.id===id?{...current,image:canvas.toDataURL("image/jpeg",.78)}:current)};img.onerror=()=>setNotice("Bild konnte nicht geladen werden.");img.src=String(reader.result)};reader.onerror=()=>setNotice("Bild konnte nicht gelesen werden.");reader.readAsDataURL(file)};
  const createCoupon=(e:FormEvent)=>{e.preventDefault();setCouponError("");const code=couponDraft.code.trim(),label=couponDraft.label.trim()||"Angebot",amount=Number(couponDraft.amount.replace(",",".").replace(/[^0-9.]/g,""));if(!code){setCouponError("Bitte einen Coupon-Code eingeben oder scannen.");return}if(coupons.some(c=>c.code.toLowerCase()===code.toLowerCase())){setCouponError("Dieser Coupon-Code ist bereits vorhanden.");return}if(!Number.isFinite(amount)||amount<=0){setCouponError("Bitte einen gültigen Rabatt in Euro eingeben.");return}setCoupons(current=>[...current,{id:Date.now(),code,label,amount,active:true}]);setCouponDraft({code:"",label:"Angebot",amount:""});setNotice(`Coupon ${code} wurde gespeichert`)};
  const chooseAutomaticProductImage=async()=>{const name=newProduct.name.trim();if(!name){setProductError("Bitte zuerst den Artikelnamen eingeben, damit ein passendes Bild gefunden wird.");return}setProductError("");setAutoImageLoading(true);const image=await findProductImageByName(name,newProduct.category);setAutoImageLoading(false);if(!image){setProductError("Zu diesem Namen wurde kein passendes Bild gefunden. Du kannst ein Foto aufnehmen oder hochladen.");return}setNewProduct(current=>({...current,image}));setNotice(`Passendes Bild für ${name} gefunden`)};
  const ean13CheckDigit=(base12:string)=>{const digits=base12.split("").map(Number);const sum=digits.reduce((total,digit,index)=>total+digit*(index%2===0?1:3),0);return String((10-(sum%10))%10)};
  const generateProductBarcode=()=>{
    for(let attempt=0;attempt<80;attempt++){
      const random=String(Math.floor(Math.random()*1_000_000_0000)).padStart(10,"0");
      const base=`29${random}`.slice(0,12);
      const code=base+ean13CheckDigit(base);
      if(!allProducts.some(product=>product.barcode===code))return code;
    }
    const base=`29${String(Date.now()).slice(-10)}`.slice(0,12);
    return base+ean13CheckDigit(base);
  };
  const openNewProductForm=()=>{setProductError("");setNewProduct(current=>({...current,barcode:current.barcode||generateProductBarcode()}));setShowProduct(true)};

  const createProduct=async(e:FormEvent)=>{e.preventDefault();setProductError("");const name=newProduct.name.trim(),barcodeValue=newProduct.barcode.trim()||generateProductBarcode(),price=Number(newProduct.price.replace(",",".").replace(/[^0-9.]/g,"")),amount=newProduct.amount.trim().replace(".",","),measure=newProduct.measure.trim();if(!name){setProductError("Bitte einen Artikelnamen eingeben.");return}if(!Number.isFinite(price)||price<=0){setProductError("Bitte einen gültigen Preis eingeben, zum Beispiel 1,49.");return}if(!amount||!/^\d+(?:[,.]\d+)?$/.test(amount)){setProductError("Bitte eine gültige Menge eingeben, zum Beispiel 500 oder 1,5.");return}if(allProducts.some(p=>p.barcode===barcodeValue)){setProductError("Dieser Barcode ist bereits bei einem anderen Artikel gespeichert.");return}let productImage=newProduct.image;if(!productImage){setAutoImageLoading(true);productImage=await findProductImageByName(name,newProduct.category);setAutoImageLoading(false)}const product:Product={id:Date.now(),name,price,unit:`${amount} ${measure||"Stück"}`,category:newProduct.category.trim()||"Eigene Artikel",barcode:barcodeValue,icon:newProduct.icon.trim()||"📦",color:"#e7f1ed",image:productImage||undefined,stock:Math.max(0,Number(newProduct.stock.replace(",","."))||0),storeType:storeType||"Alle"};const updated=[...customProducts,product];setCustomProducts(updated);setNewProduct({name:"",price:"",amount:"1",measure:"Stück",category:"Eigene Artikel",barcode:"",icon:"📦",image:"",stock:"25"});setCategory("Eigene Artikel");setSearch("");setShowProduct(false);setNotice(`${name} wurde mit passendem Bild gespeichert`)};
  const loadProductImage=(file?:File)=>{if(!file)return;if(!file.type.startsWith("image/")){setProductError("Bitte ein Produktfoto als JPG, PNG oder HEIC auswählen.");return}setProductError("");const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const max=720,scale=Math.min(1,max/Math.max(img.width,img.height)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));const ctx=canvas.getContext("2d");if(!ctx)return;ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);setNewProduct(p=>({...p,image:canvas.toDataURL("image/jpeg",.78)}))};img.onerror=()=>setProductError("Dieses Bild konnte nicht geladen werden. Bitte ein anderes Foto wählen.");img.src=String(reader.result)};reader.readAsDataURL(file)};

  const eventFormatLabel=(format:string)=>({QR_CODE:"QR-Code",AZTEC:"Aztec",DATA_MATRIX:"Data Matrix",PDF_417:"PDF417",CODE_128:"Code 128",CODE_39:"Code 39",CODE_93:"Code 93",CODABAR:"Codabar",ITF:"ITF",EAN_13:"EAN-13",EAN_8:"EAN-8",UPC_A:"UPC-A",UPC_E:"UPC-E",qr_code:"QR-Code",aztec:"Aztec",data_matrix:"Data Matrix",pdf417:"PDF417",code_128:"Code 128",code_39:"Code 39",code_93:"Code 93",codabar:"Codabar",itf:"ITF",ean_13:"EAN-13",ean_8:"EAN-8",upc_a:"UPC-A",upc_e:"UPC-E"}[format]||format||"Barcode");
  const parseBoardingPass=(code:string)=>{
    const clean=code.trim();
    if(!/^M[1-4]/.test(clean)||clean.length<58)return null;
    const passenger=clean.slice(2,22).trim().replace(/\s*\/\s*/," ");
    const from=clean.slice(30,33).trim();
    const to=clean.slice(33,36).trim();
    const carrier=clean.slice(36,39).trim();
    const flightNo=clean.slice(39,44).trim();
    const seat=clean.slice(48,52).trim();
    return{passenger,from,to,flight:`${carrier}${flightNo}`.trim(),seat};
  };
  const isEventRedeemed=(record:EventScanRecord)=>record.status==="redeemed"||Number(record.redeemCount||0)>0||!!record.redeemedAt;
  const eventDisplayName=(record:EventScanRecord)=>record.personName?.trim()||record.passenger?.trim()||"Ohne Namen";

  const commitEventHistory=(update:(current:EventScanRecord[])=>EventScanRecord[])=>{
    setEventScanHistory(current=>{
      const next=update(current).slice(0,500);
      eventHistoryRef.current=next;
      try{localStorage.setItem("kassenspiel-v16-event-scans",JSON.stringify(next))}catch{}
      return next;
    });
  };

  const unlockEventAudio=()=>{
    try{
      const AudioContextClass=window.AudioContext||(window as typeof window&{webkitAudioContext:typeof AudioContext}).webkitAudioContext;
      if(!eventAudioRef.current)eventAudioRef.current=new AudioContextClass();
      if(eventAudioRef.current.state==="suspended")void eventAudioRef.current.resume();
    }catch{}
  };
  const eventSound=(kind:"save"|"redeem"|"warn"|"bad")=>{
    try{
      unlockEventAudio();
      const context=eventAudioRef.current;
      if(!context)return;
      const patterns={
        save:[[880,0,.07],[1175,.075,.09]],
        redeem:[[740,0,.07],[1046,.07,.08],[1396,.15,.11]],
        warn:[[330,0,.11],[330,.14,.11]],
        bad:[[190,0,.18]]
      } as const;
      for(const [frequency,delay,duration] of patterns[kind]){
        const oscillator=context.createOscillator(),gain=context.createGain();
        oscillator.type=kind==="bad"?"square":"sine";
        oscillator.frequency.setValueAtTime(frequency,context.currentTime+delay);
        gain.gain.setValueAtTime(.32,context.currentTime+delay);
        gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+delay+duration);
        oscillator.connect(gain);gain.connect(context.destination);
        oscillator.start(context.currentTime+delay);
        oscillator.stop(context.currentTime+delay+duration);
      }
      if(navigator.vibrate)navigator.vibrate(kind==="redeem"?[35,35,55]:kind==="warn"?[80,40,80]:kind==="bad"?120:40);
    }catch{}
  };

  const openEventScanner=(mode:"save"|"redeem")=>{
    unlockEventAudio();
    eventModeRef.current=mode;
    setEventScanMode(mode);
    setDuplicateEvent(null);
    eventScanLockRef.current=false;
    setEventScannerError("");
    setEventScanStatus(mode==="save"?"Bereit zum Speichern neuer Tickets":"Bereit für Einlass / Einlösen");
    setShowEventScanner(true);
  };
  const setEventMode=(mode:"save"|"redeem")=>{
    eventModeRef.current=mode;
    setEventScanMode(mode);
    setDuplicateEvent(null);
    eventScanLockRef.current=false;
    setEventScanStatus(mode==="save"?"Speichermodus: Ticket wird registriert, aber noch NICHT eingelöst.":"Einlassmodus: Nur vorher gespeicherte Tickets werden eingelöst.");
  };

  const renameEventPerson=(record:EventScanRecord)=>{
    const next=window.prompt("Name der Person:",eventDisplayName(record)==="Ohne Namen"?"":eventDisplayName(record));
    if(next===null)return;
    commitEventHistory(current=>current.map(item=>item.id===record.id?{...item,personName:next.trim()}:item));
  };
  const deleteEventScan=(id:string)=>{
    commitEventHistory(current=>current.filter(item=>item.id!==id));
    setEventSwipedId(null);
    setEventScanStatus("Ticket gelöscht");
  };
  const handleEventSwipeStart=(id:string,x:number)=>{eventSwipeStartRef.current={id,x}};
  const handleEventSwipeEnd=(id:string,x:number)=>{
    const start=eventSwipeStartRef.current;
    eventSwipeStartRef.current=null;
    if(!start||start.id!==id)return;
    const diff=start.x-x;
    if(diff>55)setEventSwipedId(id);
    else if(diff<-35)setEventSwipedId(null);
  };

  const redeemEvent=(record:EventScanRecord,force=false)=>{
    const nowIso=new Date().toISOString();
    const nowLabel=new Date().toLocaleString("de-DE");
    commitEventHistory(current=>current.map(item=>{
      if(item.id!==record.id)return item;
      const previous=Number(item.redeemCount||0);
      return{
        ...item,
        status:"redeemed",
        redeemedAt:item.redeemedAt||nowIso,
        lastRedeemedAt:nowIso,
        redeemCount:previous+1
      };
    }));
    eventIgnoreRef.current={code:record.code,until:performance.now()+2400};
    eventScanLockRef.current=false;
    setDuplicateEvent(null);
    setEventScanStatus(force?`✓ Erneut eingelöst · ${eventDisplayName(record)} · ${nowLabel}`:`✓ EINLASS OK · ${eventDisplayName(record)}`);
    eventSound("redeem");
  };

  const dismissDuplicateEvent=()=>{
    if(duplicateEvent)eventIgnoreRef.current={code:duplicateEvent.code,until:performance.now()+2500};
    eventScanLockRef.current=false;
    setDuplicateEvent(null);
    setEventScanStatus("Mehrfacheinlösung abgebrochen");
  };

  const acceptEventScan=(raw:string,format="BARCODE")=>{
    const code=raw.trim();
    if(!code||eventScanLockRef.current)return;
    const now=performance.now();
    if(eventIgnoreRef.current.code===code&&now<eventIgnoreRef.current.until)return;
    const last=eventLastScanRef.current;
    if(last.code===code&&now-last.at<800)return;
    eventLastScanRef.current={code,at:now};

    const mode=eventModeRef.current;
    const history=eventHistoryRef.current;
    const existing=history.find(item=>item.code===code);

    if(mode==="redeem"){
      if(!existing){
        eventIgnoreRef.current={code,until:now+1800};
        setEventScanStatus("✕ NICHT GESPEICHERT · Ticket zuerst im Speichermodus registrieren");
        eventSound("bad");
        return;
      }
      if(isEventRedeemed(existing)){
        eventScanLockRef.current=true;
        setDuplicateEvent(existing);
        setEventScanStatus(`⚠ Bereits eingelöst · ${eventDisplayName(existing)}`);
        eventSound("warn");
        return;
      }
      redeemEvent(existing,false);
      return;
    }

    if(existing){
      eventIgnoreRef.current={code,until:now+1800};
      setEventScanStatus(`⚠ Bereits gespeichert · ${eventDisplayName(existing)}`);
      eventSound("warn");
      return;
    }

    const boarding=parseBoardingPass(code);
    const manualName=eventPersonNameRef.current.trim();
    const record:EventScanRecord={
      id:`event-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
      code,
      format:eventFormatLabel(format),
      kind:boarding?"Boarding Pass":"Event-Ticket",
      time:new Date().toLocaleString("de-DE"),
      savedAt:new Date().toISOString(),
      status:"saved",
      redeemCount:0,
      personName:manualName||boarding?.passenger||"",
      ...(boarding||{})
    };
    commitEventHistory(current=>[record,...current]);
    eventIgnoreRef.current={code,until:now+2000};
    eventPersonNameRef.current="";
    setEventPersonName("");
    setEventManualCode("");
    setEventScanStatus(`✓ GESPEICHERT · ${eventDisplayName(record)} · noch nicht eingelöst`);
    eventSound("save");
  };
  const stopEventScanner=()=>{
    eventScannerControlsRef.current?.stop();
    eventScannerControlsRef.current=null;
    const video=eventVideoRef.current as any;
    if(video&&eventNativeFrameRef.current!==null&&typeof video.cancelVideoFrameCallback==="function"){
      try{video.cancelVideoFrameCallback(eventNativeFrameRef.current)}catch{}
    }
    eventNativeFrameRef.current=null;
    eventNativeDetectorRef.current=null;
    eventNativeBusyRef.current=false;
    if(eventVideoRef.current?.srcObject){
      (eventVideoRef.current.srcObject as MediaStream).getTracks().forEach(track=>track.stop());
      eventVideoRef.current.srcObject=null;
    }
    setShowEventScanner(false);
    setDuplicateEvent(null);
    eventScanLockRef.current=false;
    setEventScannerError("");
    setEventScanStatus("");
  };
  useEffect(()=>{
    if(!showEventScanner||!eventVideoRef.current)return;
    let cancelled=false;
    const video=eventVideoRef.current;
    setEventScannerError("");
    setEventScanStatus("⚡ Kamera startet …");
    eventScanLockRef.current=false;
    eventLastScanRef.current={code:"",at:0};

    const zxingFormats=[
      BarcodeFormat.QR_CODE,
      BarcodeFormat.AZTEC,
      BarcodeFormat.DATA_MATRIX,
      BarcodeFormat.PDF_417,
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.CODE_93,
      BarcodeFormat.CODABAR,
      BarcodeFormat.ITF,
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E
    ];

    const startZXingFallback=()=>{
      const hints=new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS,zxingFormats);
      const reader=new BrowserMultiFormatReader(hints,{delayBetweenScanAttempts:5,delayBetweenScanSuccess:55});
      reader.decodeFromConstraints(
        {audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:60,min:30}}},
        video,
        (result,_error,controls)=>{
          eventScannerControlsRef.current=controls;
          if(result){
            const rawFormat=result.getBarcodeFormat();
            const format=BarcodeFormat[rawFormat]||String(rawFormat);
            acceptEventScan(result.getText(),format);
          }
        }
      ).then(controls=>{
        if(cancelled){controls.stop();return}
        eventScannerControlsRef.current=controls;
        setEventScanStatus(eventModeRef.current==="save"?"⚡ Schnellscan · Ticket speichern":"⚡ Schnellscan · Einlass / Ticket einlösen");
        const stream=video.srcObject as MediaStream|null;
        const track=stream?.getVideoTracks()[0];
        if(track){
          try{track.applyConstraints({advanced:[{focusMode:"continuous",exposureMode:"continuous"} as MediaTrackConstraintSet]})}catch{}
        }
      }).catch(()=>{
        if(!cancelled)setEventScannerError("Event-Kamera konnte nicht gestartet werden. Bitte Kamerazugriff erlauben.");
      });
    };

    const startNative=async()=>{
      const Detector=(window as any).BarcodeDetector;
      if(!Detector)return false;
      try{
        const wanted=["qr_code","aztec","data_matrix","pdf417","code_128","code_39","code_93","codabar","itf","ean_13","ean_8","upc_a","upc_e"];
        let supported:string[]=wanted;
        if(typeof Detector.getSupportedFormats==="function"){
          const all=await Detector.getSupportedFormats();
          supported=wanted.filter(x=>all.includes(x));
        }
        if(!supported.length)return false;

        const stream=await navigator.mediaDevices.getUserMedia({
          audio:false,
          video:{facingMode:{ideal:"environment"},width:{ideal:1280,max:1920},height:{ideal:720,max:1080},frameRate:{ideal:60,min:30}}
        });
        if(cancelled){stream.getTracks().forEach(t=>t.stop());return true}
        video.srcObject=stream;
        video.muted=true;
        video.setAttribute("playsinline","");
        await video.play();

        const track=stream.getVideoTracks()[0];
        if(track){
          try{
            const caps=(track as any).getCapabilities?.()||{};
            const advanced:any[]=[];
            if(Array.isArray(caps.focusMode)&&caps.focusMode.includes("continuous"))advanced.push({focusMode:"continuous"});
            if(Array.isArray(caps.exposureMode)&&caps.exposureMode.includes("continuous"))advanced.push({exposureMode:"continuous"});
            if(advanced.length)await track.applyConstraints({advanced});
          }catch{}
        }

        const detector=new Detector({formats:supported});
        eventNativeDetectorRef.current=detector;
        setEventScanStatus(eventModeRef.current==="save"?"⚡ BLITZSCAN · Ticket speichern":"⚡ BLITZSCAN · Einlass / Ticket einlösen");

        const frame=async()=>{
          if(cancelled||!eventNativeDetectorRef.current)return;
          if(!eventNativeBusyRef.current&&video.readyState>=2){
            eventNativeBusyRef.current=true;
            try{
              const results=await eventNativeDetectorRef.current.detect(video);
              if(results?.length){
                const hit=results[0];
                acceptEventScan(String(hit.rawValue||""),String(hit.format||"BARCODE"));
              }
            }catch{}
            eventNativeBusyRef.current=false;
          }
          if(cancelled)return;
          const anyVideo=video as any;
          if(typeof anyVideo.requestVideoFrameCallback==="function"){
            eventNativeFrameRef.current=anyVideo.requestVideoFrameCallback(()=>void frame());
          }else{
            eventNativeFrameRef.current=window.setTimeout(()=>void frame(),8);
          }
        };
        void frame();
        return true;
      }catch{
        if(video.srcObject){
          try{(video.srcObject as MediaStream).getTracks().forEach(t=>t.stop())}catch{}
          video.srcObject=null;
        }
        return false;
      }
    };

    void startNative().then(ok=>{
      if(!ok&&!cancelled)startZXingFallback();
    });

    return()=>{
      cancelled=true;
      eventScannerControlsRef.current?.stop();
      eventScannerControlsRef.current=null;
      const anyVideo=video as any;
      if(eventNativeFrameRef.current!==null){
        if(typeof anyVideo.cancelVideoFrameCallback==="function"){
          try{anyVideo.cancelVideoFrameCallback(eventNativeFrameRef.current)}catch{}
        }else{
          window.clearTimeout(eventNativeFrameRef.current);
        }
      }
      eventNativeFrameRef.current=null;
      eventNativeDetectorRef.current=null;
      eventNativeBusyRef.current=false;
      if(video.srcObject){
        try{(video.srcObject as MediaStream).getTracks().forEach(t=>t.stop())}catch{}
        video.srcObject=null;
      }
    };
  },[showEventScanner]);

  const startProductCamera=async()=>{setPhotoCameraError("");try{if(!navigator.mediaDevices?.getUserMedia)throw new Error("camera");const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}}});productStreamRef.current=stream;setShowPhotoCamera(true)}catch{setPhotoCameraError("Die Kamera konnte nicht geöffnet werden. Bitte den Kamerazugriff im Browser erlauben.");setShowPhotoCamera(true)}};
  useEffect(()=>{if(showPhotoCamera&&productVideoRef.current&&productStreamRef.current){productVideoRef.current.srcObject=productStreamRef.current;void productVideoRef.current.play()}},[showPhotoCamera]);
  const stopProductCamera=()=>{productStreamRef.current?.getTracks().forEach(track=>track.stop());productStreamRef.current=null;if(productVideoRef.current)productVideoRef.current.srcObject=null;setShowPhotoCamera(false)};
  const captureProductPhoto=()=>{const video=productVideoRef.current;if(!video||video.readyState<2){setPhotoCameraError("Das Kamerabild ist noch nicht bereit.");return}const source=document.createElement("canvas");source.width=video.videoWidth;source.height=video.videoHeight;const sourceCtx=source.getContext("2d");if(!sourceCtx)return;sourceCtx.drawImage(video,0,0);const max=720,scale=Math.min(1,max/Math.max(source.width,source.height)),output=document.createElement("canvas");output.width=Math.round(source.width*scale);output.height=Math.round(source.height*scale);const outputCtx=output.getContext("2d");if(!outputCtx)return;outputCtx.drawImage(source,0,0,output.width,output.height);setNewProduct(p=>({...p,image:output.toDataURL("image/jpeg",.8)}));stopProductCamera();setNotice("Produktfoto aufgenommen")};
  useEffect(()=>()=>productStreamRef.current?.getTracks().forEach(track=>track.stop()),[]);
  const loadLogo=(file?:File)=>{if(!file)return;if(!file.type.startsWith("image/")){setNotice("Bitte eine Bilddatei auswählen");return}const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const max=600,scale=Math.min(1,max/Math.max(img.width,img.height)),canvas=document.createElement("canvas");canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);const ctx=canvas.getContext("2d");if(!ctx)return;ctx.filter="grayscale(1) contrast(1.15)";ctx.drawImage(img,0,0,canvas.width,canvas.height);setLogoDraft(canvas.toDataURL("image/png"))};img.src=String(reader.result)};reader.readAsDataURL(file)};
  const saveSettings=()=>{setSettings({storeName:storeDraft.trim()||"Mein Laden",logo:logoDraft});setShowSettings(false);setNotice("Laden & Logo wurden gespeichert")};
  const saveReceipt=()=>{if(!receipt)return;const logo=settings.logo?`<img src="${settings.logo}" style="display:block;max-width:150px;max-height:70px;margin:0 auto;filter:grayscale(1)">`:`<h2>${settings.storeName}</h2>`;const lines=receipt.items.map(i=>`<div><span>${i.quantity} × ${i.name}</span><b>${money(i.quantity*i.price)}</b></div>`).join("");const barcodeCanvas=document.querySelector(".receipt-preview-modal .receipt-barcode canvas") as HTMLCanvasElement|null;const qrCanvas=document.querySelector(".receipt-preview-modal .receipt-qr canvas") as HTMLCanvasElement|null;const barcodeImage=barcodeCanvas?.toDataURL("image/png")||"";const qrImage=qrCanvas?.toDataURL("image/png")||"";const html=`<!doctype html><meta charset="utf-8"><title>Bon ${receipt.number}</title><style>body{width:72mm;margin:0 auto;padding:6mm 4mm;font:12px monospace;color:#000}header{text-align:center}div{display:flex;justify-content:space-between;margin:5px 0}hr{border:0;border-top:1px dashed #000}.total{font-size:16px}.barcode{display:block;width:100%;height:55px;object-fit:fill;margin:12px 0 2px}</style><header>${logo}<p>${receipt.kind==="return"?"RÜCKGABEBON":"KASSENBON"}</p></header><p>${receipt.date} · Bon ${receipt.number}</p><hr>${lines}<hr><div class="total"><b>SUMME</b><b>${money(receipt.total)}</b></div><div><span>Zahlung</span><span>${receipt.payment}</span></div><hr>${barcodeImage?`<img class="barcode" src="${barcodeImage}">`:""}<p style="text-align:center">${receipt.barcode}<br><br>Barcode scannen, um den Bon digital zu öffnen.</p>`;const url=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=`Kassenbon-${receipt.number}.html`;a.click();URL.revokeObjectURL(url);setNotice("Bon wurde gespeichert")};


  const savedEventCount=eventScanHistory.filter(item=>!isEventRedeemed(item)).length;
  const redeemedEventCount=eventScanHistory.filter(item=>isEventRedeemed(item)).length;
  const multipleRedeemCount=eventScanHistory.filter(item=>Number(item.redeemCount||0)>1).length;

  const renderEventRows=(limit?:number)=>{
    const rows=typeof limit==="number"?eventScanHistory.slice(0,limit):eventScanHistory;
    if(!rows.length)return <p className="event-empty">Noch keine Tickets gespeichert.</p>;
    return rows.map(scan=>{
      const redeemed=isEventRedeemed(scan);
      const swiped=eventSwipedId===scan.id;
      return <div key={scan.id} className={`event-ticket-row ${swiped?"swiped":""}`} onTouchStart={e=>handleEventSwipeStart(scan.id,e.touches[0]?.clientX||0)} onTouchEnd={e=>handleEventSwipeEnd(scan.id,e.changedTouches[0]?.clientX||0)}>
        <button className="event-swipe-delete" onClick={()=>deleteEventScan(scan.id)}>Löschen</button>
        <article className={`event-ticket-card ${redeemed?"redeemed":"saved"}`}>
          <span className="event-ticket-icon">{scan.kind==="Boarding Pass"?"✈️":"🎫"}</span>
          <div className="event-ticket-main">
            <div className="event-ticket-title"><strong>{eventDisplayName(scan)}</strong><span className={redeemed?"redeemed":"saved"}>{redeemed?"Eingelöst":"Gespeichert"}</span></div>
            <small>{scan.kind} · {scan.format}{scan.from||scan.to?` · ${scan.from||"?"} → ${scan.to||"?"}`:""}{scan.flight?` · ${scan.flight}`:""}{scan.seat?` · Sitz ${scan.seat}`:""}</small>
            <code>{scan.code}</code>
            <div className="event-ticket-meta"><span>Gespeichert: {scan.time}</span>{redeemed&&<span>Eingelöst: {scan.lastRedeemedAt?new Date(scan.lastRedeemedAt).toLocaleString("de-DE"):scan.redeemedAt?new Date(scan.redeemedAt).toLocaleString("de-DE"):"—"}</span>}{Number(scan.redeemCount||0)>1&&<b>{scan.redeemCount}× eingelöst</b>}</div>
          </div>
          <div className="event-ticket-actions">
            <button onClick={()=>renameEventPerson(scan)}>✎ Name</button>
            <button className="delete" onClick={()=>deleteEventScan(scan.id)}>🗑</button>
          </div>
        </article>
      </div>
    });
  };

  const eventScannerOverlay=showEventScanner?<div className="modal-backdrop event-scanner-backdrop"><section className="event-scanner-modal">
    <button className="modal-close" onClick={stopEventScanner}>×</button>
    <span className="modal-kicker">EVENTKASSE · QR · BARCODE · BOARDING PASS</span>
    <h2>{eventScanMode==="save"?"Tickets zuerst speichern":"Einlass – Tickets einlösen"}</h2>
    <p>{eventScanMode==="save"?"Speichere die Tickets vor dem Event. Sie gelten danach noch NICHT als eingelöst.":"Scanne die Tickets der ankommenden Personen. Ein bereits eingelöstes Ticket wird sofort erkannt und gesperrt."}</p>
    <div className="event-mode-switch">
      <button className={eventScanMode==="save"?"active":""} onClick={()=>setEventMode("save")}><b>1</b> Tickets speichern</button>
      <button className={eventScanMode==="redeem"?"active redeem":""} onClick={()=>setEventMode("redeem")}><b>2</b> Einlass / einlösen</button>
    </div>
    {eventScanMode==="save"&&<label className="event-person-input">Name der Person <span>(optional)</span><input value={eventPersonName} onChange={e=>{setEventPersonName(e.target.value);eventPersonNameRef.current=e.target.value}} placeholder="z. B. Max Mustermann"/></label>}
    <div className="event-camera-view"><video ref={eventVideoRef} playsInline muted/><div className="event-scan-frame"><i/><i/><i/><i/><span/></div><small>⚡ QR-Code oder Barcode kurz in den Rahmen halten</small></div>
    {eventScannerError&&<p className="scanner-error">{eventScannerError}</p>}
    {eventScanStatus&&<p className={`event-scan-status ${eventScanMode}`}>{eventScanStatus}</p>}
    <div className="event-manual-scan"><input value={eventManualCode} onChange={e=>setEventManualCode(e.target.value)} onKeyDown={e=>e.key==="Enter"&&acceptEventScan(eventManualCode,"MANUELL")} placeholder="QR-/Barcode-Inhalt manuell eingeben"/><button disabled={!eventManualCode.trim()} onClick={()=>acceptEventScan(eventManualCode,"MANUELL")}>{eventScanMode==="save"?"Speichern":"Einlösen"}</button></div>
    <div className="event-scan-history"><div className="event-history-head"><div><strong>Zuletzt gespeicherte Tickets</strong><small> · nach links wischen oder 🗑 drücken</small></div></div>{renderEventRows(6)}</div>
  </section></div>:null;

  const duplicateEventOverlay=duplicateEvent?<div className="modal-backdrop event-duplicate-backdrop"><section className="event-duplicate-modal">
    <div className="event-duplicate-symbol">⚠️</div>
    <span className="modal-kicker">TICKET BEREITS GESCANNT</span>
    <h2>Dieses Ticket wurde schon eingelöst</h2>
    <p><b>{eventDisplayName(duplicateEvent)}</b><br/>{duplicateEvent.kind} · {duplicateEvent.format}</p>
    <code>{duplicateEvent.code}</code>
    <div className="event-duplicate-info"><span>Schon eingelöst</span><b>{Math.max(1,Number(duplicateEvent.redeemCount||1))}×</b></div>
    <div className="event-duplicate-actions"><button onClick={dismissDuplicateEvent}>Nicht nochmal</button><button className="danger-allow" onClick={()=>redeemEvent(duplicateEvent,true)}>Trotzdem erneut einlösen</button></div>
  </section></div>:null;


  const globalStatusBanner=(!browserOnline||testMode)?<div className={`global-mode-banner ${!browserOnline?"offline":""} ${testMode?"test":""}`}>
    {!browserOnline&&<span><b>● OFFLINE</b> · Kasse arbeitet lokal. Restaurant-Aktionen werden synchronisiert, sobald Internet zurück ist.</span>}
    {testMode&&<span><b>🧪 TESTMODUS</b> · Verkäufe, Rückgaben und Test-Restaurantbestellungen verändern keinen echten Umsatz oder Lagerbestand.</span>}
    <button onClick={()=>void openOpsCenter("system")}>System öffnen</button>
  </div>:null;

  const opsSystemButton=<button className={`ops-open-button ${opsUnreadCount?"has-alerts":""}`} onClick={()=>void openOpsCenter("overview")}>🛠 System{opsUnreadCount>0&&<b>{Math.min(99,opsUnreadCount)}</b>}</button>;

  const opsCenterModal=showOpsCenter?<div className="modal-backdrop ops-center-backdrop"><section className="ops-center-modal">
    <button className="modal-close" onClick={()=>setShowOpsCenter(false)}>×</button>
    <div className="ops-center-head"><div><span className="modal-kicker">KASSENSPIEL {KASSENSPIEL_VERSION}</span><h2>Systemzentrale</h2><p>Einrichtung, Backups, Benachrichtigungen, Papierkorb, Testmodus und Systemcheck.</p></div><div className={`ops-online-chip ${browserOnline?"online":"offline"}`}><i/>{browserOnline?"ONLINE":"OFFLINE"}</div></div>
    <nav className="ops-tabs">
      <button className={opsTab==="overview"?"active":""} onClick={()=>setOpsTab("overview")}>Übersicht</button>
      {canManageAccounts&&<button className={opsTab==="setup"?"active":""} onClick={()=>setOpsTab("setup")}>Einrichtung</button>}
      <button className={opsTab==="backups"?"active":""} onClick={()=>setOpsTab("backups")}>Backups</button>
      <button className={opsTab==="trash"?"active":""} onClick={()=>setOpsTab("trash")}>Papierkorb {opsTrash.length>0&&<b>{opsTrash.length}</b>}</button>
      <button className={opsTab==="notifications"?"active":""} onClick={()=>setOpsTab("notifications")}>Meldungen {opsUnreadCount>0&&<b>{Math.min(99,opsUnreadCount)}</b>}</button>
      <button className={opsTab==="system"?"active":""} onClick={()=>setOpsTab("system")}>Systemcheck</button>
    </nav>
    {opsError&&<div className="ops-error">{opsError}<button onClick={()=>setOpsError("")}>×</button></div>}

    {opsTab==="overview"&&<div className="ops-panel">
      <div className="ops-metric-grid">
        <article><span>↗</span><small>Umsatz heute</small><strong>{money(todayReceiptSales+todayRestaurantRevenue)}</strong><em>Kasse + Restaurant</em></article>
        <article><span>▤</span><small>Bons heute</small><strong>{todayReceipts.length}</strong><em>{todayReturns} Rückgabe{todayReturns===1?"":"n"}</em></article>
        <article><span>🍽️</span><small>Offene Restaurant-Tische</small><strong>{new Set(restaurantOrders.map(order=>order.tableId)).size}</strong><em>{restaurantOrders.length} Bestellungen</em></article>
        <article><span>♥</span><small>Trinkgeld heute</small><strong>{money(todayTips)}</strong><em>{todayRestaurantPayments.length} Gastro-Zahlungen</em></article>
      </div>
      <div className="ops-overview-columns">
        <section><h3>Heute am stärksten</h3>{todayTopItems.length?<div className="ops-top-items">{todayTopItems.map(([name,count],index)=><div key={name}><b>{index+1}</b><span>{name}</span><strong>{count}×</strong></div>)}</div>:<p className="ops-empty">Heute noch keine Verkäufe.</p>}</section>
        <section><h3>Aktuelle Hinweise</h3>{generatedOpsNotifications.length?<div className="ops-mini-alerts">{generatedOpsNotifications.slice(0,5).map(item=><div key={item.id} className={item.level}><b>{item.level==="error"?"!":item.level==="warning"?"⚠":"i"}</b><span><strong>{item.title}</strong><small>{item.body}</small></span></div>)}</div>:<div className="ops-all-good">✓ Keine akuten Hinweise</div>}</section>
      </div>
      <div className="ops-quick-actions">
        <button onClick={()=>setOpsTab("notifications")}>🔔 Meldungen</button>
        <button onClick={()=>setOpsTab("system")}>✓ Systemcheck</button>
        {canManageAccounts&&<button onClick={()=>setOpsTab("backups")}>⟳ Backup</button>}
        <button onClick={()=>setTestMode(value=>!value)} className={testMode?"active-test":""}>{testMode?"🧪 Testmodus beenden":"🧪 Testmodus starten"}</button>
      </div>
    </div>}

    {opsTab==="setup"&&canManageAccounts&&<div className="ops-panel ops-setup">
      <div className="ops-setup-progress">{[0,1,2,3,4,5].map(step=><button key={step} className={`${step===opsSetupStep?"active":""} ${step<opsSetupStep||opsOnboarding.completed?"done":""}`} onClick={()=>setOpsSetupStep(step)}><b>{step<5?step+1:"✓"}</b><span>{["Laden","Standard","Zahlung","Drucker","Restaurant","Fertig"][step]}</span></button>)}</div>
      {opsSetupStep===0&&<section className="ops-setup-card"><span className="ops-setup-icon">🏪</span><h3>1. Laden einrichten</h3><p>Lege den Namen fest, der auf der Kasse und auf dem Bon erscheint.</p><label>Ladenname<input value={opsSetupStoreName} onChange={e=>setOpsSetupStoreName(e.target.value)} placeholder="Mein Laden"/></label><button className="primary" onClick={async()=>{const name=opsSetupStoreName.trim()||"Mein Laden";setSettings(current=>({...current,storeName:name}));setStoreDraft(name);await saveOpsOnboarding({brandDone:true},1)}}>Speichern & weiter</button></section>}
      {opsSetupStep===1&&<section className="ops-setup-card"><span className="ops-setup-icon">▦</span><h3>2. Standard-Laden</h3><p>Welcher Bereich soll für dieses Unternehmen als Standard gelten?</p><label>Standard<select value={opsSetupDefaultStore} onChange={e=>setOpsSetupDefaultStore(e.target.value)}>{availableStoreOptions.filter(option=>option.type!=="Alle").map(option=><option key={option.type} value={option.type}>{option.icon} {option.type}</option>)}</select></label><button className="primary" onClick={async()=>{await saveOpsPayload({defaultStore:opsSetupDefaultStore});await saveOpsOnboarding({storeDone:true},2)}}>Speichern & weiter</button></section>}
      {opsSetupStep===2&&<section className="ops-setup-card"><span className="ops-setup-icon">💳</span><h3>3. Zahlungen & Bon</h3><p>Aktuelle Regel für <b>{opsSetupDefaultStore}</b>: {getStoreRule(opsSetupDefaultStore).cardPayment?"Bar + Karte":"nur Bar"} · Barcode {getStoreRule(opsSetupDefaultStore).receiptBarcode?"an":"aus"} · Bon-QR {getStoreRule(opsSetupDefaultStore).receiptQr?"an":"aus"}.</p><div className="ops-setup-actions"><button onClick={openStoreRules}>Laden-Regeln öffnen</button><button className="primary" onClick={()=>void saveOpsOnboarding({paymentDone:true},3)}>Weiter</button></div></section>}
      {opsSetupStep===3&&<section className="ops-setup-card"><span className="ops-setup-icon">🖨️</span><h3>4. Drucker-Zuordnung</h3><p>Die Browser-Kasse merkt sich drei logische Druckziele. Der tatsächliche Druck läuft über den Druckdialog des Geräts.</p><label>Druckmodus<select value={opsPrinterDraft.printMode} onChange={e=>setOpsPrinterDraft({...opsPrinterDraft,printMode:e.target.value as "browser"|"disabled"})}><option value="browser">Browser-Druck</option><option value="disabled">Druck deaktiviert</option></select></label><div className="ops-printer-grid"><label>Kundenbon<input value={opsPrinterDraft.customerPrinter} onChange={e=>setOpsPrinterDraft({...opsPrinterDraft,customerPrinter:e.target.value})}/><button type="button" onClick={()=>testLogicalPrinter(opsPrinterDraft.customerPrinter,"KUNDENBON")}>Testdruck</button></label><label>Küche<input value={opsPrinterDraft.kitchenPrinter} onChange={e=>setOpsPrinterDraft({...opsPrinterDraft,kitchenPrinter:e.target.value})}/><button type="button" onClick={()=>testLogicalPrinter(opsPrinterDraft.kitchenPrinter,"KÜCHENBON")}>Testdruck</button></label><label>Bar<input value={opsPrinterDraft.barPrinter} onChange={e=>setOpsPrinterDraft({...opsPrinterDraft,barPrinter:e.target.value})}/><button type="button" onClick={()=>testLogicalPrinter(opsPrinterDraft.barPrinter,"BARBON")}>Testdruck</button></label></div><button className="primary" onClick={async()=>{await saveOpsPayload(opsPrinterDraft);await saveOpsOnboarding({printerDone:true},4)}}>Speichern & weiter</button></section>}
      {opsSetupStep===4&&<section className="ops-setup-card"><span className="ops-setup-icon">🍽️</span><h3>5. Restaurant</h3>{availableStoreOptions.some(option=>option.type==="Restaurant")?<><p>Restaurant ist freigegeben. Du kannst einen manuellen Raumplan oder den RoomPlan/LiDAR-Workflow nutzen.</p><div className="ops-setup-actions"><button onClick={()=>{setShowOpsCenter(false);setStoreType("Restaurant");setNotice("Restaurant-Einrichtung geöffnet")}}>Restaurant jetzt öffnen</button><button className="primary" onClick={()=>void saveOpsOnboarding({restaurantDone:true},5)}>Später / weiter</button></div></>:<><p>Restaurant ist für diese Firma nicht freigegeben. Dieser Schritt kann übersprungen werden.</p><button className="primary" onClick={()=>void saveOpsOnboarding({restaurantDone:true},5)}>Weiter</button></>}</section>}
      {opsSetupStep===5&&<section className="ops-setup-card final"><span className="ops-setup-icon">✓</span><h3>Kassenspiel ist bereit</h3><p>Nach Abschluss wird sofort eine zusätzliche Sicherung erstellt. Das tägliche Server-Backup läuft unabhängig davon automatisch.</p><button className="primary" disabled={opsLoading} onClick={()=>void finishOpsSetup()}>Einrichtung abschließen</button></section>}
    </div>}

    {opsTab==="backups"&&<div className="ops-panel">
      <div className="ops-section-head"><div><h3>Backups & Wiederherstellung</h3><p>Supabase erstellt täglich automatisch eine Serversicherung und behält die letzten 14 automatischen Backups je Firma.</p></div>{canManageAccounts&&<div className="ops-backup-create"><input value={opsBackupLabel} onChange={e=>setOpsBackupLabel(e.target.value)} placeholder="Optionaler Name"/><button disabled={opsLoading} onClick={()=>void createOpsBackup(false)}>＋ Backup jetzt</button></div>}</div>
      <div className="ops-backup-list">{opsBackups.length?opsBackups.map(backup=><article key={backup.id}><span>{backup.isAuto?"⟳":"▣"}</span><div><strong>{backup.label}</strong><small>{new Date(backup.createdAt).toLocaleString("de-DE")} · {backup.isAuto?"automatisch":backup.createdByName||"manuell"}</small></div>{canManageAccounts&&<button disabled={opsRestoreBusy===backup.id} onClick={()=>void restoreOpsBackup(backup.id)}>{opsRestoreBusy===backup.id?"Wird geladen …":"Wiederherstellen"}</button>}</article>):<div className="ops-empty">Noch kein Backup sichtbar.</div>}</div>
      <button className="ops-export-button" onClick={downloadOpsSnapshot}>↓ Zusätzlich JSON-Export herunterladen</button>
    </div>}

    {opsTab==="trash"&&<div className="ops-panel">
      <div className="ops-section-head"><div><h3>Papierkorb</h3><p>Eigene Produkte und gelöschte Raumplan-Elemente landen hier zuerst. Einträge bleiben 30 Tage markiert.</p></div></div>
      <div className="ops-trash-list">{opsTrash.length?opsTrash.map(item=><article key={item.id}><span>{item.entityType==="product"?"📦":item.entityType==="restaurant_element"?"▦":"🗑"}</span><div><strong>{item.label||item.entityType}</strong><small>{item.storeName||"Firma"} · gelöscht {new Date(item.deletedAt).toLocaleString("de-DE")}{item.deletedByName?` von ${item.deletedByName}`:""}</small></div><button disabled={opsRestoreBusy===item.id} onClick={()=>void restoreOpsTrash(item)}>Wiederherstellen</button>{canManageAccounts&&<button className="danger" disabled={opsRestoreBusy===item.id} onClick={()=>void deleteOpsTrashForever(item.id)}>Endgültig</button>}</article>):<div className="ops-empty">Papierkorb ist leer.</div>}</div>
    </div>}

    {opsTab==="notifications"&&<div className="ops-panel">
      <div className="ops-section-head"><div><h3>Benachrichtigungszentrale</h3><p>Restaurant, Reservierungen, Lager, Offline-Zustand und Systemmeldungen an einem Ort.</p></div></div>
      <div className="ops-notification-list">
        {generatedOpsNotifications.map(item=><article key={item.id} className={`generated ${item.level}`}><span>{item.level==="error"?"!":item.level==="warning"?"⚠":"i"}</span><div><strong>{item.title}</strong><p>{item.body}</p><small>Live-Hinweis</small></div></article>)}
        {opsNotifications.map(item=><article key={item.id} className={`${item.level} ${item.read?"read":""}`}><span>{item.level==="error"?"!":item.level==="warning"?"⚠":item.level==="success"?"✓":"i"}</span><div><strong>{item.title}</strong><p>{item.body}</p><small>{new Date(item.createdAt).toLocaleString("de-DE")}</small></div>{!item.read&&<button onClick={()=>void markOpsNotificationRead(item.id)}>Gelesen</button>}</article>)}
        {!generatedOpsNotifications.length&&!opsNotifications.length&&<div className="ops-all-good">✓ Keine Meldungen</div>}
      </div>
    </div>}

    {opsTab==="system"&&<div className="ops-panel">
      <div className="ops-system-top">
        <section><h3>Alles funktioniert?</h3><p>Prüft die wichtigsten Kassenspiel-Dienste direkt gegen Supabase.</p><button className="primary" disabled={opsLoading} onClick={()=>void runOpsSystemCheck()}>{opsLoading?"Prüfung läuft …":"✓ Systemcheck starten"}</button></section>
        <section className={`ops-test-card ${testMode?"active":""}`}><h3>🧪 Testmodus</h3><p>Testverkäufe und Test-Restaurantbestellungen verändern keinen echten Umsatz oder Lagerbestand.</p><button onClick={()=>setTestMode(value=>!value)}>{testMode?"Testmodus beenden":"Testmodus starten"}</button></section>
      </div>
      {opsChecks.length>0&&<div className="ops-check-list">{opsChecks.map(check=><article key={check.name} className={check.ok?"ok":"bad"}><span>{check.ok?"✓":"!"}</span><div><strong>{check.label}</strong><small>{check.ok?(check.warning||`${check.latencyMs??0} ms`):(check.error||"Fehler")}</small></div></article>)}</div>}
      <div className="ops-system-grid">
        <section><h3>🖨️ Drucker</h3><p><b>Kunden:</b> {opsPayload.customerPrinter||"Browser-Drucker"}<br/><b>Küche:</b> {opsPayload.kitchenPrinter||"Küchendrucker"}<br/><b>Bar:</b> {opsPayload.barPrinter||"Bar-Drucker"}</p><button onClick={()=>setOpsTab("setup")}>Drucker einrichten</button></section>
        <section><h3>⟳ Backup</h3><p>{lastOpsBackup?`Letztes Backup: ${new Date(lastOpsBackup.createdAt).toLocaleString("de-DE")}`:"Noch kein Backup geladen."}</p><button onClick={()=>setOpsTab("backups")}>Backups öffnen</button></section>
        <section><h3>📱 Gerät</h3><p>{typeof navigator!=="undefined"?(navigator.platform||"Browser"):"Browser"}<br/>{browserOnline?"Internet verbunden":"Keine Verbindung"}</p><small>Version {KASSENSPIEL_VERSION}</small></section>
        <section><h3>🔐 Sicherheit</h3><p>Firmenrechte, Manager-PIN, Aktivitätsprotokoll und serverseitig getrennte Daten bleiben aktiv.</p><small>{currentAuthUser?.role==="superadmin"?"Groß-Admin":currentAuthUser?.role==="company_admin"?"Firmen-Admin":"Mitarbeiter"}</small></section>
      </div>
    </div>}
  </section></div>:null;

  if(!loggedIn)return <main className="login-page"><section className="login-card auth-login-card"><div className="login-brand"><div className="brand-mark"><span/><span/><span/></div><div><strong>KASSENSPIEL</strong><small>Supermarkt-Kassensimulator</small></div></div>{authView==="login"&&<><div className="login-copy"><span>GESCHÜTZTER KASSENBEREICH</span><h1>An der Kasse anmelden</h1><p>Melde dich mit deinem Kassenkonto an.</p></div><form onSubmit={login}><label>Benutzername<input autoFocus value={username} onChange={e=>setUsername(e.target.value)} placeholder="Benutzername"/></label><label>Passwort<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Passwort"/></label>{loginError&&<p className="login-error">{loginError}</p>}{authNotice&&<p className="login-success">{authNotice}</p>}<button>Anmelden →</button></form><div className="auth-login-actions"><button onClick={()=>{setAuthView("employee");setLoginError("");setAuthNotice("")}}>Mitarbeiter registrieren</button></div></>}{authView==="company"&&<><div className="login-copy"><span>FIRMENKONTO</span><h1>Firma registrieren</h1><p>Erstellt eine Firma mit einem eigenen Firmen-Admin.</p></div><form onSubmit={registerCompany}><label>Firmenname<input autoFocus value={companySignup.companyName} onChange={e=>setCompanySignup({...companySignup,companyName:e.target.value})} placeholder="z. B. Yildiz Markt"/></label><label>Name des Firmen-Admins<input value={companySignup.displayName} onChange={e=>setCompanySignup({...companySignup,displayName:e.target.value})} placeholder="Vor- und Nachname"/></label><label>Benutzername<input value={companySignup.username} onChange={e=>setCompanySignup({...companySignup,username:e.target.value})} placeholder="Benutzername"/></label><label>Passwort<input type="password" value={companySignup.password} onChange={e=>setCompanySignup({...companySignup,password:e.target.value})} placeholder="Mindestens 4 Zeichen"/></label>{loginError&&<p className="login-error">{loginError}</p>}<button>Firmenkonto erstellen →</button></form><button className="auth-back-button" onClick={()=>{setAuthView("login");setLoginError("")}}>← Zur Anmeldung</button></>}{authView==="employee"&&<><div className="login-copy"><span>MITARBEITERKONTO</span><h1>Mitarbeiter registrieren</h1><p>Du brauchst den Firmen-Code deines Betriebs.</p></div><form onSubmit={registerEmployee}><label>Firmen-Code<input autoFocus value={employeeSignup.companyCode} onChange={e=>setEmployeeSignup({...employeeSignup,companyCode:e.target.value.toUpperCase()})} placeholder="z. B. STAR-001"/></label><label>Name<input value={employeeSignup.displayName} onChange={e=>setEmployeeSignup({...employeeSignup,displayName:e.target.value})} placeholder="Vor- und Nachname"/></label><label>Benutzername<input value={employeeSignup.username} onChange={e=>setEmployeeSignup({...employeeSignup,username:e.target.value})} placeholder="Benutzername"/></label><label>Passwort<input type="password" value={employeeSignup.password} onChange={e=>setEmployeeSignup({...employeeSignup,password:e.target.value})} placeholder="Mindestens 4 Zeichen"/></label>{loginError&&<p className="login-error">{loginError}</p>}<button>Mitarbeiterkonto erstellen →</button></form><button className="auth-back-button" onClick={()=>{setAuthView("login");setLoginError("")}}>← Zur Anmeldung</button></>}</section></main>;

  if(showCustomerMode)return <main className="customer-display-page customer-display-inline">
    <header className="customer-display-header">
      <div className="customer-display-brand">
        {customerViewData.logo?<img src={customerViewData.logo} alt="Logo"/>:<div className="customer-display-mark"><span/><span/><span/></div>}
        <div><strong>{customerViewData.storeName||"Kassenspiel"}</strong><small>{customerViewData.storeType||"Live-Kundenansicht"}</small></div>
      </div>
      <div className={`customer-live-pill ${customerLiveConnected&&remoteCustomerData?"online":"offline"}`}><i/>{customerLiveConnected&&remoteCustomerData?"LIVE":"WARTET AUF KASSE"}</div>
      <div className="customer-display-clock">{clock}</div>
      <button className="customer-return-cashier" onClick={()=>{setShowCustomerMode(false);setRemoteCustomerData(null);setCustomerLiveConnected(false)}}>← Kasse</button>
    </header>

    {customerLiveError&&<div className="customer-live-error">{customerLiveError}</div>}

    <div className="customer-5050-layout">
      <section className="customer-purchase-half">
        {!remoteCustomerData&&customerLiveConnected?<div className="customer-half-welcome">
          <div className="customer-welcome-icon">⌛</div>
          <h1>Warte auf die Kasse</h1>
          <p>Der Einkauf erscheint hier automatisch.</p>
        </div>:customerViewData.status==="idle"?<div className="customer-half-welcome">
          <div className="customer-welcome-icon">✓</div>
          <h1>Willkommen!</h1>
          <p>Der nächste Einkauf wird live angezeigt.</p>
        </div>:<>
          <section className="customer-items-panel customer-items-panel-half">
            <div className="customer-panel-title"><span>{customerViewData.status==="paid"?"Ihr Einkauf":"Aktueller Einkauf"}</span><b>{customerViewData.items.reduce((sum,item)=>sum+Math.max(0,item.quantity),0)} Artikel</b></div>
            <div className="customer-items-list">
              {customerViewData.items.map(item=><article key={item.id}>
                <div className="customer-item-qty">{item.quantity}×</div>
                <div className="customer-item-info"><strong>{item.name}</strong><small>{money(item.unitPrice)}{item.unit?" · "+item.unit:""}</small></div>
                <div className="customer-item-total">{money(item.total)}</div>
              </article>)}
            </div>
          </section>

          <aside className={"customer-total-panel customer-total-panel-half "+customerViewData.status}>
            {customerViewData.status==="paid"&&<div className="customer-paid-badge"><span>✓</span><strong>Vielen Dank!</strong><small>{customerViewData.receiptNumber?"Bon "+customerViewData.receiptNumber:"Zahlung abgeschlossen"}</small></div>}
            {customerViewData.status==="payment"&&<div className="customer-payment-badge"><span>{customerViewData.payment==="Karte"?"▣":"€"}</span><strong>{customerViewData.payment==="Karte"?"Kartenzahlung":"Barzahlung"}</strong></div>}
            <div className="customer-total-main"><small>{customerViewData.status==="paid"?"Bezahlt":"Zu zahlen"}</small><strong>{money(customerViewData.total)}</strong></div>
            {customerViewData.payment==="Bar"&&(customerViewData.status==="payment"||customerViewData.status==="paid")&&<div className="customer-cash-grid">
              <div><small>Gegeben</small><strong>{money(Number(customerViewData.given||0))}</strong></div>
              <div className="change"><small>Rückgeld</small><strong>{money(Number(customerViewData.change||0))}</strong></div>
            </div>}
          </aside>
        </>}
      </section>

      <aside className="customer-ad-half">
        <div className="customer-ad-label"><span>WERBUNG</span><button className={adSoundEnabled?"sound-on":"sound-off"} onClick={()=>setAdSoundEnabled(value=>!value)}>{adSoundEnabled?"🔊 Ton an":"🔇 Ton aus"}</button></div>

        <BackgroundAudioPlayer music={customerBackgroundMusic} enabled={adPreferences.musicEnabled} volume={adPreferences.musicVolume} soundEnabled={adSoundEnabled}/>

        {persistentAdMedia&&<div className={`customer-persistent-player ${currentPersistentVisible?"visible":"audio-only"}`}>
          {youtubeVideoId(persistentAdMedia.url)?<ManagedYoutubePlayer url={persistentAdMedia.url} visible={currentPersistentVisible} keepAudio loopPlayback volume={Math.max(0,Math.min(1,Number(persistentAdMedia.volume??.65)))} soundEnabled={adSoundEnabled}/>:<ManagedDirectVideo url={persistentAdMedia.url} visible={currentPersistentVisible} keepAudio loopPlayback volume={Math.max(0,Math.min(1,Number(persistentAdMedia.volume??.65)))} soundEnabled={adSoundEnabled}/>}
        </div>}

        {customerAdSlide?.kind==="video"?<div className={`customer-ad-video-wrap ${customerAdSlide.continueAudio?"persistent-scene":""}`}>
          {customerAdSlide.continueAudio?<div className="persistent-scene-placeholder"><span>▶</span><small>{customerAdSlide.name||"Werbevideo"}</small></div>:youtubeVideoId(customerAdSlide.url)?<ManagedYoutubePlayer key={customerAdSlide.id} url={customerAdSlide.url} visible keepAudio={false} loopPlayback={customerAdSlide.playMode==="duration"||customerAdSlides.length<=1} volume={customerAdSlide.volume} soundEnabled={adSoundEnabled} onEnded={customerAdSlide.playMode==="full"?nextCustomerAd:undefined}/>:<ManagedDirectVideo key={customerAdSlide.id} url={customerAdSlide.url} visible keepAudio={false} loopPlayback={customerAdSlide.playMode==="duration"||customerAdSlides.length<=1} volume={customerAdSlide.volume} soundEnabled={adSoundEnabled} onEnded={customerAdSlide.playMode==="full"?nextCustomerAd:undefined}/>}
        </div>:customerAdSlide?.kind==="image"?<div className="customer-image-ad"><img src={customerAdSlide.url} alt={customerAdSlide.name}/><div className="customer-image-ad-caption">{customerAdSlide.name}</div></div>:customerAdSlide?.kind==="product"?<div className="customer-product-ad">
          <div className="customer-product-ad-media">
            {customerAdSlide.image?<img src={customerAdSlide.image} alt={customerAdSlide.name}/>:<span>{customerAdSlide.icon||"🛍️"}</span>}
          </div>
          <div className="customer-product-ad-copy">
            <small>JETZT ERHÄLTLICH</small>
            <h2>{customerAdSlide.name}</h2>
            <strong>{money(customerAdSlide.price)}</strong>
            <p>Entdecken Sie weitere Produkte direkt bei uns.</p>
          </div>
        </div>:<div className="customer-ad-empty">
          <div className="customer-ad-empty-mark">★</div>
          <h2>{settings.storeName||"Kassenspiel"}</h2>
          <p>{customerAdStore?"Hier erscheinen nur Werbung und Produkte dieses Ladens.":"Warte auf den geöffneten Laden der Kasse."}</p>
        </div>}
        {customerAdSlide&&<div className="customer-scene-meta"><span>{customerAdSlide.kind==="video"&&customerAdSlide.continueAudio?"Ton läuft weiter":customerAdSlide.kind==="video"&&customerAdSlide.playMode==="full"?"bis Videoende":`${Math.round(customerAdSlide.durationSeconds)} Sek.`}</span>{customerBackgroundMusic&&adPreferences.musicEnabled&&<span>♪ Hintergrundmusik</span>}</div>}
        {customerAdSlides.length>1&&<div className="customer-ad-dots">{customerAdSlides.slice(0,12).map((slide,index)=><i key={slide.id} className={index===customerAdIndex%customerAdSlides.length?"active":""}/>)}</div>}
      </aside>
    </div>
  </main>;

  if(!storeType)return <main className="store-select-page">{globalStatusBanner}{opsCenterModal}<section className="store-select-card"><div className="login-brand"><div className="brand-mark"><span/><span/><span/></div><div><strong>KASSENSPIEL</strong><small>Wähle dein Geschäft</small></div></div><span className="modal-kicker">SPIEL STARTEN</span><h1>Welche Kasse möchtest du öffnen?</h1><p>Jeder Laden hat ein eigenes Sortiment. „Alle“ enthält alle Produkte gemeinsam.</p><button className="store-live-customer-button" onClick={openCustomerDisplay}>📺 Kundenansicht auf diesem Gerät</button><button className="store-ad-manager-button" onClick={openAdManager}>🎬 Werbung verwalten</button><button className="store-system-button" onClick={()=>void openOpsCenter("overview")}>🛠 System & Einrichtung{opsUnreadCount>0&&<b>{Math.min(99,opsUnreadCount)}</b>}</button><small className="store-live-customer-help">Mit demselben Konto auf einem zweiten Handy anmelden und hier öffnen. Die Kasse auf dem anderen Gerät wird live angezeigt.</small><div className="store-choice-grid">{availableStoreOptions.map(option=>{const isEvent=option.type==="Event";const count=isEvent?eventScanHistory.length:option.type==="Alle"?allProducts.length:allProducts.filter(p=>p.storeType===option.type).length;return <button key={option.type} onClick={()=>{setStoreType(option.type);setCategory("Alle");setNotice(`${option.type} geöffnet`)}}><span>{option.icon}</span><strong>{option.type}</strong><small>{option.description}<br/><b>{count} {isEvent?"Tickets":"Produkte"}</b>{!isEvent&&<><br/><em>{getStoreRule(option.type).cardPayment?"💳 Karte erlaubt":"💶 Nur Barzahlung"}</em></>}</small></button>})}{canCreateCustomStore&&<button className="create-store-choice" onClick={async()=>{const name=window.prompt("Wie soll der neue Laden heißen?","")?.trim();if(!name)return;if(allStoreOptions.some(s=>s.type.toLowerCase()===name.toLowerCase())){setNotice("Diesen Laden gibt es bereits");return}try{if(currentAuthUser?.role!=="superadmin"){const result=await companyAdminSync("add_company_store",{name});applyAuthPayload(result);try{const permissions=await companyAdminSync("get_permissions");if(Array.isArray(permissions.companies))setAuthCompanies(permissions.companies)}catch{}}const next={type:name,icon:"＋",description:"Eigener Laden · startet mit 0 Produkten"};setCustomStores(current=>[...current,next]);setStoreType(name);setCategory("Alle");setNotice(`${name} erstellt · 0 Produkte`)}catch(error){setNotice(error instanceof Error?error.message:"Laden konnte nicht erstellt werden")}}}><span>＋</span><strong>Neuen Laden erstellen</strong><small>Eigener Laden · startet mit 0 Produkten</small></button>}</div><button className="store-logout" onClick={logout}>Zurück zur Anmeldung</button></section></main>;

  if(storeType==="Restaurant"){
    const layout=restaurantEditing?restaurantLayoutDraft:restaurantLayout;
    const selectedTable=layout?.elements.find(element=>element.id===restaurantSelectedTable&&element.type==="table")||null;
    const selectedElement=restaurantLayoutDraft?.elements.find(element=>element.id===restaurantSelectedElement)||null;
    const selectedOrders=restaurantSelectedTable?restaurantOrdersFor(restaurantSelectedTable):[];
    const selectedGross=restaurantSelectedTable?restaurantTotalFor(restaurantSelectedTable):0;
    const selectedPaid=restaurantSelectedTable?(restaurantPaidByTable[restaurantSelectedTable]||0):0;
    const selectedTotal=restaurantSelectedTable?restaurantDueFor(restaurantSelectedTable):0;
    const filteredRestaurantProducts=restaurantProducts.filter(product=>{const q=restaurantOrderSearch.trim().toLowerCase();return !q||product.name.toLowerCase().includes(q)||product.category.toLowerCase().includes(q)});
    const draftTotal=Math.round(restaurantDraftItems.reduce((sum,item)=>sum+item.price*item.quantity,0)*100)/100;
    return <main className="restaurant-shell">{globalStatusBanner}{opsCenterModal}
      <header className="topbar restaurant-topbar"><div className="brand"><div className="brand-mark"><span/><span/><span/></div><div><strong>RESTAURANT</strong><small>{settings.storeName} · Live-Tischplan</small></div></div><div className={`restaurant-live-pill ${restaurantUnreadCount?"has-unread":""} ${!restaurantOnline?"offline":""}`}>{!restaurantOnline?<>● OFFLINE · {restaurantOfflineQueue.length} wartet</>:restaurantUnreadCount?<><b>{restaurantUnreadCount}</b> neue Bestellung{restaurantUnreadCount===1?"":"en"}</>:"● LIVE"}</div><div className="header-actions"><button onClick={()=>{setRestaurantToolsTab("kitchen");setShowRestaurantTools(true)}}>🍳 Küche</button><button onClick={()=>{setRestaurantToolsTab("reservations");setShowRestaurantTools(true)}}>📅 Reservierungen</button><button onClick={()=>setShowPickupMonitor(true)}>📟 Abholung</button><button onClick={()=>setShowRestaurantProduct(true)}>＋ Menüartikel</button><button onClick={openAdManager}>📺 Werbung</button>{opsSystemButton}<button onClick={()=>{setRestaurantToolsTab("system");setShowRestaurantTools(true)}}>⚙ Restaurant Ultra</button>{restaurantLayout&&<button onClick={beginRestaurantManual}>✎ Raum bearbeiten</button>}{canManageAccounts&&<button onClick={openStoreRules}>⚙ Laden-Regeln</button>}<button onClick={()=>setStoreType(null)}>Laden wechseln</button>{canManageAccounts&&<button onClick={()=>{setShowAccountManager(true);setAuthNotice("")}}>👥 Konten</button>}<button onClick={logout}>Abmelden</button></div></header>
      {restaurantError&&<div className="restaurant-error">{restaurantError}<button onClick={()=>setRestaurantError("")}>×</button></div>}

      {!restaurantLayout&&!restaurantEditing?<section className="restaurant-start">
        <div className="restaurant-start-card"><span className="restaurant-start-icon">🍽️</span><span className="modal-kicker">RAUM EINRICHTEN</span><h1>Wie möchtest du dein Restaurant anlegen?</h1><p>Der Raumplan wird für die ganze Firma gespeichert. Danach sehen alle Mitarbeiter dieselben Tische, Bestellungen und Status.</p>
          <div className="restaurant-start-options three">
            <button className="true-roomscan-option" onClick={()=>void startTrueRoomScan()}><span>⌁</span><strong>Echter Raumscan <em>LiDAR</em></strong><small>Raum komplett filmen. Wände, Türen und Tische werden mit echten Maßen und Positionen übernommen.</small></button>
            <button onClick={beginRestaurantManual}><span>✎</span><strong>Manuell planen</strong><small>Raumgröße einstellen, Tische/Küche/Theke/Eingang hinzufügen und frei verschieben.</small></button>
            <button onClick={()=>void startRestaurantScan()}><span>◎</span><strong>Browser-Assistent</strong><small>Fallback ohne LiDAR: Kamera + markierte Scanpunkte als bearbeitbarer Vorschlag.</small></button>
          </div>
          <div className="restaurant-scan-note strong">Der echte Scan nutzt Apples RoomPlan auf einem LiDAR-fähigen iPhone/iPad. Die Kasse erhält danach automatisch die gemessenen Positionen und Abmessungen.</div>
        </div>
      </section>:<div className={`restaurant-workspace ${restaurantEditing?"editing":""}`}>
        <section className="restaurant-map-panel">
          <div className="restaurant-map-toolbar">
            <div><span className="modal-kicker">{restaurantEditing?"RAUMPLAN BEARBEITEN":"TISCHPLAN"}</span><h2>{restaurantEditing?"Inventar platzieren":"Restaurant live"}</h2>{layout?.mode==="roomplan"&&<small className="roomplan-badge">⌁ Apple RoomPlan · echte Raumkoordinaten{layout.roomMeters?.width?` · ${layout.roomMeters.width.toFixed(1)} × ${layout.roomMeters.depth.toFixed(1)} m`:""}</small>}</div>
            {restaurantEditing&&restaurantLayoutDraft?<div className="restaurant-room-size"><label>Breite <input type="range" min="600" max="1800" step="50" value={restaurantLayoutDraft.width} onChange={e=>setRestaurantLayoutDraft({...restaurantLayoutDraft,width:Number(e.target.value)})}/><b>{restaurantLayoutDraft.width}</b></label><label>Tiefe <input type="range" min="400" max="1200" step="50" value={restaurantLayoutDraft.height} onChange={e=>setRestaurantLayoutDraft({...restaurantLayoutDraft,height:Number(e.target.value)})}/><b>{restaurantLayoutDraft.height}</b></label></div>:<div className="restaurant-map-legend"><span className="empty">Frei</span><span className="new">Neu</span><span className="preparing">In Arbeit</span><span className="done">Fertig</span></div>}
          </div>
          {restaurantEditing&&<div className="restaurant-inventory"><strong>Inventar</strong><button onClick={()=>addRestaurantElement("table")}>＋ Tisch</button><button onClick={()=>addRestaurantElement("kitchen")}>＋ Küche</button><button onClick={()=>addRestaurantElement("counter")}>＋ Theke</button><button onClick={()=>addRestaurantElement("entrance")}>＋ Eingang</button><button className="scan-button true" onClick={()=>void startTrueRoomScan()}>⌁ Echter RoomPlan-Scan</button><button className="scan-button" onClick={()=>void startRestaurantScan()}>◎ Browser-Assistent</button></div>}
          <div className="restaurant-map-scroll">
            <div ref={restaurantCanvasRef} className="restaurant-canvas" style={{aspectRatio:`${layout?.width||1000}/${layout?.height||650}`}} onClick={()=>restaurantEditing&&setRestaurantSelectedElement(null)}>
              <div className="restaurant-grid-lines"/>
              {(layout?.surfaces||[]).map(surface=><i key={surface.id} className={`restaurant-scan-surface ${surface.kind}`} style={{left:`${surface.x/(layout?.width||1000)*100}%`,top:`${surface.y/(layout?.height||650)*100}%`,width:`${surface.length/(layout?.width||1000)*100}%`,transform:`translate(-50%,-50%) rotate(${surface.rotation||0}deg)`}}><span>{surface.kind==="door"?"Tür":surface.kind==="window"?"Fenster":surface.kind==="opening"?"Öffnung":""}</span></i>)}
              {(layout?.elements||[]).map(element=>{
                const status=element.type==="table"?restaurantStatusFor(element.id):"";
                const unread=element.type==="table"&&restaurantOrdersFor(element.id).some(order=>order.unread);
                const reservation=element.type==="table"?restaurantUpcomingReservation(element.id):null;
                const style={left:`${element.x/(layout?.width||1000)*100}%`,top:`${element.y/(layout?.height||650)*100}%`,width:`${element.w/(layout?.width||1000)*100}%`,height:`${element.h/(layout?.height||650)*100}%`,transform:`rotate(${element.rotation||0}deg)`};
                return <button type="button" data-id={element.id} key={element.id} className={`restaurant-room-element ${element.type} ${status} ${element.shape||"rect"} ${restaurantSelectedElement===element.id?"selected":""}`} style={style} onClick={event=>{event.stopPropagation();if(restaurantEditing)setRestaurantSelectedElement(element.id);else if(element.type==="table")void openRestaurantTable(element)}} onPointerDown={event=>onRestaurantElementPointerDown(event,element)} onPointerMove={onRestaurantElementPointerMove} onPointerUp={onRestaurantElementPointerUp} onPointerCancel={onRestaurantElementPointerUp}>
                  {unread&&<i className="restaurant-unread-badge">1</i>}{reservation&&<i className="restaurant-reservation-badge">R</i>}
                  <span>{element.type==="table"?"◉":element.type==="kitchen"?"♨":element.type==="counter"?"▰":"⇥"}</span><strong>{element.label}</strong>{element.type==="table"&&<small>{element.serviceMode==="drinks"?"Nur Getränke":element.serviceMode==="food"?"Nur Essen":"Essen & Getränke"}{restaurantDueFor(element.id)>0?` · ${money(restaurantDueFor(element.id))}`:""}{restaurantTableOpenMinutes(element.id)>0?` · ${restaurantTableOpenMinutes(element.id)} Min.`:""}{restaurantUpcomingReservation(element.id)?` · 📅 ${restaurantUpcomingReservation(element.id)?.guestName}`:""}</small>}
                </button>
              })}
              {!(layout?.elements||[]).length&&<div className="restaurant-empty-map">Noch kein Inventar · unten/oben „Tisch“, „Küche“, „Theke“ oder „Eingang“ hinzufügen.</div>}
            </div>
          </div>
          {restaurantEditing&&<div className="restaurant-editor-footer">
            {selectedElement?<div className="restaurant-element-editor"><label>Bezeichnung<input value={selectedElement.label} onChange={e=>updateRestaurantElement(selectedElement.id,{label:e.target.value})}/></label>{selectedElement.type==="table"&&<><label>Tischnummer<input value={selectedElement.number||""} onChange={e=>updateRestaurantElement(selectedElement.id,{number:e.target.value,label:e.target.value?`Tisch ${e.target.value}`:selectedElement.label})}/></label><label>Nutzung<select value={selectedElement.serviceMode||"all"} onChange={e=>updateRestaurantElement(selectedElement.id,{serviceMode:e.target.value as RestaurantServiceMode})}><option value="all">Essen & Getränke</option><option value="drinks">Nur Getränke</option><option value="food">Nur Essen</option></select></label><label>Form<select value={selectedElement.shape||"round"} onChange={e=>updateRestaurantElement(selectedElement.id,{shape:e.target.value as "round"|"rect"})}><option value="round">Rund</option><option value="rect">Rechteckig</option></select></label></>}<label>Breite<input type="range" min="50" max="300" value={selectedElement.w} onChange={e=>updateRestaurantElement(selectedElement.id,{w:Number(e.target.value)})}/></label><label>Höhe<input type="range" min="40" max="220" value={selectedElement.h} onChange={e=>updateRestaurantElement(selectedElement.id,{h:Number(e.target.value)})}/></label><button className="danger" onClick={()=>deleteRestaurantElement(selectedElement.id)}>Element löschen</button></div>:<p>Element anklicken und verschieben. Danach kannst du Name, Nutzung, Form und Größe ändern.</p>}
            <div className="restaurant-editor-actions"><button onClick={()=>{setRestaurantEditing(false);setRestaurantLayoutDraft(null);setRestaurantSelectedElement(null)}}>Abbrechen</button><button className="primary" onClick={()=>void saveRestaurantLayout()} disabled={restaurantLoading}>Raumplan speichern</button></div>
          </div>}
        </section>

        {!restaurantEditing&&<aside className="restaurant-order-panel">
          {!selectedTable?<div className="restaurant-no-table"><span>☝</span><h2>Tisch auswählen</h2><p>Klicke links auf einen Tisch, um Bestellungen, Status und Bezahlung zu öffnen.</p>{restaurantUnreadCount>0&&<div className="restaurant-unread-callout"><b>{restaurantUnreadCount}</b><span>ungelesene Tischbestellung{restaurantUnreadCount===1?"":"en"}</span></div>}</div>:<>
            <div className="restaurant-table-head"><div><span className="modal-kicker">TISCH</span><h2>{selectedTable.label}</h2><small>{selectedTable.serviceMode==="drinks"?"Nur Getränke":selectedTable.serviceMode==="food"?"Nur Essen":"Essen & Getränke"} · offen seit {restaurantTableOpenMinutes(selectedTable.id)} Min.{selectedOrders[0]?.assignedToName?` · Kellner: ${selectedOrders[0].assignedToName}`:""}</small></div><div className="restaurant-table-money"><strong>{money(selectedTotal)}</strong>{selectedPaid>0&&<small>{money(selectedPaid)} bereits bezahlt · Gesamt {money(selectedGross)}</small>}</div></div>
            <div className="restaurant-table-tools"><button onClick={()=>void takeOverRestaurantTable()}>🙋 Tisch übernehmen</button><select value={restaurantTransferTarget} onChange={e=>setRestaurantTransferTarget(e.target.value)}><option value="">Zieltisch …</option>{(restaurantLayout?.elements||[]).filter(e=>e.type==="table"&&e.id!==selectedTable.id).map(e=><option key={e.id} value={e.id}>{e.label}</option>)}</select><button disabled={!restaurantTransferTarget} onClick={()=>void transferRestaurantTable("transfer_table")}>⇄ Tisch wechseln</button><button disabled={!restaurantTransferTarget} onClick={()=>void transferRestaurantTable("merge_tables")}>⊕ Zusammenlegen</button></div>
            <div className="restaurant-existing-orders"><h3>Offene Bestellungen</h3>{selectedOrders.length?selectedOrders.map(order=><article key={order.id} className={order.status}><div className="restaurant-order-meta"><strong>{order.createdByName||"Mitarbeiter"}</strong><small>{new Date(order.createdAt).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})} · {restaurantOrderTypeLabel(order.orderType)} · {order.guestCount||1} Pers.</small><span>{order.status==="new"?"Neu":order.status==="preparing"?"In Arbeit":order.status==="done"?"Fertig":"Gesehen"}</span></div><ul>{order.items.map((item,index)=><li key={item.lineId||`${order.id}-${index}`} className={`restaurant-line-${item.itemStatus||"new"}`}><span><b>{item.quantity}× {item.name}</b><small>{restaurantCourseLabel(item.course)}{item.guest?` · Person ${item.guest}`:""}{item.modifiers?.length?` · ${item.modifiers.join(", ")}`:""}{item.note?` · ${item.note}`:""}</small></span><b>{money(item.price*item.quantity)}</b></li>)}</ul>{order.note&&<p>Notiz: {order.note}</p>}<div className="restaurant-order-actions">{order.status==="new"&&<button onClick={()=>void setRestaurantOrderStatus(order.id,"preparing")}>▶ In Arbeit</button>}{order.status==="preparing"&&<button onClick={()=>void setRestaurantOrderStatus(order.id,"done")}>✓ Fertig</button>}<button onClick={()=>setRestaurantKitchenPrintOrder(order)}>🖨 Küchenbon</button><button className="danger" onClick={()=>void setRestaurantOrderStatus(order.id,"cancelled")}>Stornieren</button></div></article>):<div className="restaurant-empty-orders">Noch keine offene Bestellung.</div>}</div>
            <div className={`restaurant-new-order ${restaurantOverloaded?"paused":""}`}><div className="restaurant-new-order-title"><h3>Neue Bestellung</h3><button onClick={()=>setShowRestaurantProduct(true)}>＋ Menüartikel</button></div>{restaurantOverloaded&&<div className="restaurant-overload-warning">⏸ Automatisch pausiert · {restaurantActiveCount} offene Bestellungen</div>}<div className="restaurant-order-options"><label>Bestellart<select value={restaurantOrderType} onChange={e=>setRestaurantOrderType(e.target.value as any)}><option value="dine_in">Vor Ort</option><option value="takeaway">Take-away</option><option value="delivery">Lieferung</option></select></label><label>Personen<input type="number" min="1" max="99" value={restaurantGuestCount} onChange={e=>setRestaurantGuestCount(Math.max(1,Number(e.target.value)||1))}/></label><label>Gang<select value={restaurantDraftCourse} onChange={e=>setRestaurantDraftCourse(e.target.value as RestaurantCourse)}><option value="starter">Vorspeise</option><option value="main">Hauptgang</option><option value="dessert">Dessert</option><option value="drinks">Getränke</option><option value="other">Sonstiges</option></select></label><label>Person #<input type="number" min="0" max="99" value={restaurantDraftGuest} onChange={e=>setRestaurantDraftGuest(Math.max(0,Number(e.target.value)||0))}/></label></div><input className="restaurant-product-search" value={restaurantOrderSearch} onChange={e=>setRestaurantOrderSearch(e.target.value)} placeholder="Speisen/Getränke suchen …"/><input className="restaurant-product-search" value={restaurantDraftModifier} onChange={e=>setRestaurantDraftModifier(e.target.value)} placeholder="Extra für neu hinzugefügte Artikel, z. B. ohne Zwiebeln …"/><div className="restaurant-menu-grid">{filteredRestaurantProducts.slice(0,40).map(product=>{const sold=restaurantSoldOutIds.has(String(product.id))||(stocks[String(product.id)]??product.stock??99)<=0;return <button key={product.id} disabled={sold||restaurantOverloaded} className={sold?"sold-out":""} onClick={()=>addRestaurantDraftItem(product)}><span>{product.icon}</span><strong>{product.name}</strong><small>{sold?"AUSVERKAUFT":`${money(product.price)} · Bestand ${stocks[String(product.id)]??product.stock??99}`}</small></button>})}{!filteredRestaurantProducts.length&&<p>Noch keine Restaurant-Produkte. Über „＋ Menüartikel“ hinzufügen.</p>}</div>
              {!!restaurantDraftItems.length&&<div className="restaurant-draft"><h4>Neue Bestellung · {money(draftTotal)}</h4>{restaurantDraftItems.map(item=><div key={item.lineId||item.id} className="restaurant-draft-line"><span><b>{item.name}</b><small>{restaurantCourseLabel(item.course)}{item.guest?` · Person ${item.guest}`:""}</small><input value={item.note||""} onChange={e=>updateRestaurantDraftLine(item.lineId||String(item.id),{note:e.target.value})} placeholder="Extra / ohne …"/></span><div><button onClick={()=>changeRestaurantDraftQty(item.lineId||String(item.id),-1)}>−</button><b>{item.quantity}</b><button onClick={()=>changeRestaurantDraftQty(item.lineId||String(item.id),1)}>＋</button></div><strong>{money(item.price*item.quantity)}</strong></div>)}<textarea value={restaurantOrderNote} onChange={e=>setRestaurantOrderNote(e.target.value)} placeholder="Notiz zur ganzen Bestellung …"/><button className="restaurant-send-order" onClick={()=>void submitRestaurantOrder()} disabled={restaurantLoading||restaurantOverloaded}>Bestellung senden</button></div>}
            </div>
            {selectedOrders.length>0&&selectedTotal>0&&<div className="restaurant-payment-box"><h3>Rechnung & Trinkgeld</h3><div className="restaurant-split-tabs"><button className={restaurantSplitMode==="full"?"active":""} onClick={()=>setRestaurantSplitMode("full")}>Alles</button><button className={restaurantSplitMode==="items"?"active":""} onClick={()=>setRestaurantSplitMode("items")}>Artikel</button><button className={restaurantSplitMode==="person"?"active":""} onClick={()=>setRestaurantSplitMode("person")}>Person</button><button className={restaurantSplitMode==="amount"?"active":""} onClick={()=>setRestaurantSplitMode("amount")}>Betrag</button></div>{restaurantSplitMode==="items"&&<div className="restaurant-split-items">{selectedOrders.flatMap(order=>order.items.map((item,index)=>{const key=`${order.id}:${item.lineId||item.id}`;return <label key={key}><input type="checkbox" checked={restaurantSplitLines.includes(key)} onChange={()=>setRestaurantSplitLines(current=>current.includes(key)?current.filter(x=>x!==key):[...current,key])}/><span>{item.quantity}× {item.name}</span><b>{money(item.price*item.quantity)}</b></label>}))}</div>}{restaurantSplitMode==="person"&&<label>Person auswählen<input type="number" min="1" max="99" value={restaurantSplitGuest} onChange={e=>setRestaurantSplitGuest(Math.max(1,Number(e.target.value)||1))}/></label>}{restaurantSplitMode==="amount"&&<label>Freier Teilbetrag<input inputMode="decimal" value={restaurantSplitAmount} onChange={e=>setRestaurantSplitAmount(e.target.value)} placeholder="0,00"/></label>}<label>Trinkgeld<input inputMode="decimal" value={restaurantTip} onChange={e=>setRestaurantTip(e.target.value)} placeholder="0,00"/><small>z. B. 2,00 €</small></label><div className="restaurant-payment-options"><button className={restaurantPayMode==="Bar"?"active":""} onClick={()=>setRestaurantPayMode("Bar")}>€ Bar</button>{activeStoreRule.cardPayment&&<button className={restaurantPayMode==="Karte"?"active":""} onClick={()=>setRestaurantPayMode("Karte")}>▣ Karte</button>}</div>{restaurantPayMode==="Bar"&&<label>Gegeben<input inputMode="decimal" value={restaurantCash} onChange={e=>setRestaurantCash(e.target.value)} placeholder="0,00"/><small>Rückgeld: {money(Math.max(0,(Number(restaurantCash.replace(",","."))||0)-restaurantSplitPayAmount()-(Number(restaurantTip.replace(",","."))||0)))}</small></label>}<div className="restaurant-payment-summary"><span>Offen</span><b>{money(selectedTotal)}</b><span>Diese Zahlung</span><strong>{money(restaurantSplitPayAmount())}</strong></div>{restaurantPayMode&&<button className="restaurant-pay-button" onClick={()=>void payRestaurantTable()} disabled={restaurantLoading||restaurantSplitPayAmount()<=0}>{money(restaurantSplitPayAmount())} bezahlen</button>}</div>}
          </>}
        </aside>}
      </div>}

      {showRestaurantTools&&<div className="modal-backdrop restaurant-tools-backdrop"><section className="restaurant-tools-modal"><button className="modal-close" onClick={()=>setShowRestaurantTools(false)}>×</button><span className="modal-kicker">RESTAURANT ULTRA</span><h2>Restaurant-Zentrale</h2><div className="restaurant-tools-tabs"><button className={restaurantToolsTab==="kitchen"?"active":""} onClick={()=>setRestaurantToolsTab("kitchen")}>🍳 Küche</button><button className={restaurantToolsTab==="reservations"?"active":""} onClick={()=>setRestaurantToolsTab("reservations")}>📅 Reservierungen</button><button className={restaurantToolsTab==="cashbook"?"active":""} onClick={()=>setRestaurantToolsTab("cashbook")}>€ Schicht & Kassenbuch</button><button className={restaurantToolsTab==="system"?"active":""} onClick={()=>setRestaurantToolsTab("system")}>⚙ System</button><button className={restaurantToolsTab==="audit"?"active":""} onClick={()=>setRestaurantToolsTab("audit")}>🕘 Protokoll</button></div>
        {restaurantToolsTab==="kitchen"&&<div className="restaurant-kitchen-monitor"><div className="restaurant-tool-head"><div><h3>Küchenmonitor</h3><p>Einzelne Artikel können unabhängig voneinander fertiggestellt werden.</p></div><div className={`system-chip ${restaurantOverloaded?"warn":"ok"}`}>{restaurantOverloaded?"ÜBERLASTET":"BESTELLANNAHME AKTIV"}</div></div><div className="restaurant-kitchen-orders">{restaurantOrders.length?restaurantOrders.map(order=>{const wait=Math.floor((Date.now()-order.createdAt)/60000);return <article key={order.id} className={wait>Number(restaurantSettings.waitWarningMinutes||15)?"late":""}><header><div><strong>{order.tableLabel}</strong><small>{restaurantOrderTypeLabel(order.orderType)} · {order.createdByName||"Mitarbeiter"} · {wait} Min.</small></div><span>{order.status==="done"?"✓ Fertig":order.status==="preparing"?"In Arbeit":"Neu"}</span></header>{(["starter","main","dessert","drinks","other"] as RestaurantCourse[]).map(course=>{const lines=order.items.filter(i=>(i.course||"main")===course);return lines.length?<section key={course}><h4>{restaurantCourseLabel(course)}</h4>{lines.map((item,index)=><div key={item.lineId||index} className={`kitchen-line ${item.itemStatus||"new"}`}><span><b>{item.quantity}× {item.name}</b><small>{item.guest?`Person ${item.guest} · `:""}{item.modifiers?.join(", ")}{item.note?` · ${item.note}`:""}</small></span><div><button onClick={()=>void setRestaurantItemStatus(order.id,item.lineId||String(item.id),"preparing")}>▶</button><button onClick={()=>void setRestaurantItemStatus(order.id,item.lineId||String(item.id),"done")}>✓</button></div></div>)}</section>:null})}<footer><button onClick={()=>void setRestaurantOrderStatus(order.id,"preparing")}>Alles in Arbeit</button><button onClick={()=>void setRestaurantOrderStatus(order.id,"done")}>Alles fertig</button><button onClick={()=>setRestaurantKitchenPrintOrder(order)}>🖨 Küchenbon</button></footer></article>}):<div className="restaurant-tool-empty">Keine offenen Küchenbestellungen.</div>}</div><div className="restaurant-availability"><h3>Verfügbarkeit</h3>{restaurantProducts.map(product=><button key={product.id} className={restaurantSoldOutIds.has(String(product.id))?"sold":""} onClick={()=>void toggleRestaurantSoldOut(product)}><span>{product.icon} {product.name}</span><b>{restaurantSoldOutIds.has(String(product.id))?"AUSVERKAUFT":"Verfügbar"}</b></button>)}</div></div>}
        {restaurantToolsTab==="reservations"&&<div className="restaurant-reservations"><div className="reservation-form"><h3>Neue Reservierung</h3><input value={reservationDraft.guestName} onChange={e=>setReservationDraft({...reservationDraft,guestName:e.target.value})} placeholder="Name"/><input type="datetime-local" value={reservationDraft.reservationAt} onChange={e=>setReservationDraft({...reservationDraft,reservationAt:e.target.value})}/><div><input type="number" min="1" value={reservationDraft.guestCount} onChange={e=>setReservationDraft({...reservationDraft,guestCount:e.target.value})} placeholder="Personen"/><select value={reservationDraft.tableId} onChange={e=>setReservationDraft({...reservationDraft,tableId:e.target.value})}><option value="">Tisch später</option>{(restaurantLayout?.elements||[]).filter(e=>e.type==="table").map(e=><option key={e.id} value={e.id}>{e.label}</option>)}</select></div><input value={reservationDraft.phone} onChange={e=>setReservationDraft({...reservationDraft,phone:e.target.value})} placeholder="Telefon optional"/><textarea value={reservationDraft.note} onChange={e=>setReservationDraft({...reservationDraft,note:e.target.value})} placeholder="Notiz"/><button onClick={()=>void createRestaurantReservation()}>Reservierung speichern</button></div><div className="reservation-list"><h3>Bevorstehend</h3>{restaurantReservations.filter(r=>r.status==="reserved").map(r=><article key={r.id}><div><strong>{r.guestName} · {r.guestCount} Pers.</strong><small>{new Date(r.reservationAt).toLocaleString("de-DE")} · {r.tableLabel||"noch kein Tisch"}{r.phone?` · ${r.phone}`:""}</small>{r.note&&<p>{r.note}</p>}</div><div><button onClick={()=>void updateRestaurantReservation(r.id,"arrived")}>✓ Angekommen</button><button onClick={()=>void updateRestaurantReservation(r.id,"cancelled")}>Absagen</button><button className="danger" onClick={()=>void deleteRestaurantReservation(r.id)}>Löschen</button></div></article>)}{!restaurantReservations.filter(r=>r.status==="reserved").length&&<p>Keine offenen Reservierungen.</p>}</div></div>}
        {restaurantToolsTab==="cashbook"&&<div className="restaurant-cashbook"><section><h3>Schicht</h3>{restaurantShifts.find(s=>s.userId===currentAuthUser?.id&&!s.closedAt)?<div className="shift-open"><strong>Schicht läuft seit {new Date(restaurantShifts.find(s=>s.userId===currentAuthUser?.id&&!s.closedAt)!.openedAt).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})}</strong><input inputMode="decimal" value={shiftCash} onChange={e=>setShiftCash(e.target.value)} placeholder="Kassenbestand bei Abschluss"/><button onClick={()=>void closeRestaurantShift(restaurantShifts.find(s=>s.userId===currentAuthUser?.id&&!s.closedAt)!.id)}>Schicht abschließen</button></div>:<div className="shift-open"><input inputMode="decimal" value={shiftCash} onChange={e=>setShiftCash(e.target.value)} placeholder="Startbestand Bargeld"/><button onClick={()=>void openRestaurantShift()}>Schicht öffnen</button></div>}<div className="tip-summary"><span>Mein Trinkgeld (7 Tage)</span><strong>{money(restaurantPayments.filter(p=>p.createdByName===currentAuthUser?.displayName).reduce((s,p)=>s+p.tipAmount,0))}</strong></div></section><section><h3>Kassenbuch</h3><div className="cashbook-form"><select value={cashbookDraft.kind} onChange={e=>setCashbookDraft({...cashbookDraft,kind:e.target.value as any})}><option value="deposit">Geldeinlage</option><option value="withdrawal">Geldentnahme</option></select><input inputMode="decimal" value={cashbookDraft.amount} onChange={e=>setCashbookDraft({...cashbookDraft,amount:e.target.value})} placeholder="Betrag"/><input value={cashbookDraft.reason} onChange={e=>setCashbookDraft({...cashbookDraft,reason:e.target.value})} placeholder="Grund"/><button onClick={()=>void addRestaurantCashbook()}>Eintragen</button></div><div className="cashbook-list">{restaurantCashbook.map(row=><div key={row.id}><span>{row.kind==="deposit"?"＋":"−"} {row.reason||row.kind}</span><b>{row.kind==="deposit"?"+":"-"}{money(row.amount)}</b><small>{row.createdByName} · {new Date(row.createdAt).toLocaleString("de-DE")}</small></div>)}</div></section></div>}
        {restaurantToolsTab==="system"&&<div className="restaurant-system"><div className="system-grid"><article><small>Supabase / Live</small><strong className={restaurantOnline?"ok":"bad"}>{restaurantOnline?"● Online":"● Offline"}</strong><span>{restaurantOfflineQueue.length} Offline-Aktionen warten</span></article><article><small>Offene Bestellungen</small><strong>{restaurantOrders.length}</strong><span>Warnung ab {restaurantSettings.autoPauseThreshold||"aus"}</span></article><article><small>Geräte online</small><strong>{restaurantDevices.filter(d=>Date.now()-d.lastSeen<25000).length}</strong><span>{restaurantDevices.length} registriert</span></article><article><small>Reservierungen</small><strong>{restaurantReservations.filter(r=>r.status==="reserved").length}</strong><span>bevorstehend</span></article></div><section className="restaurant-settings-grid"><label>Auto-Pause ab offenen Bestellungen<input type="number" min="0" value={restaurantSettings.autoPauseThreshold||0} onChange={e=>void saveRestaurantSettings({autoPauseThreshold:Number(e.target.value)||0})}/></label><label>Wartezeit-Warnung (Min.)<input type="number" min="1" value={restaurantSettings.waitWarningMinutes||15} onChange={e=>void saveRestaurantSettings({waitWarningMinutes:Number(e.target.value)||15})}/></label><label><input type="checkbox" checked={restaurantSettings.kitchenSound!==false} onChange={e=>void saveRestaurantSettings({kitchenSound:e.target.checked})}/> Küchenton bei neuer Bestellung</label>{canManageAccounts&&<label>Manager-PIN<input inputMode="numeric" value={managerPinDraft} onChange={e=>setManagerPinDraft(e.target.value.replace(/\D/g,"").slice(0,8))} placeholder="4–8 Ziffern"/><button onClick={()=>void saveRestaurantManagerPin()}>PIN speichern</button></label>}</section><div className="restaurant-device-actions"><button onClick={renameRestaurantDevice}>Dieses Gerät umbenennen</button><button onClick={exportRestaurantBackup}>Backup als JSON exportieren</button><button onClick={()=>void flushRestaurantOfflineQueue()} disabled={!restaurantOfflineQueue.length}>Offline-Warteschlange senden</button></div><div className="restaurant-device-list"><h3>Geräte</h3>{restaurantDevices.map(device=><article key={device.deviceId}><div><strong>{device.name}</strong><small>{device.userName} · {Date.now()-device.lastSeen<25000?"online":`zuletzt ${new Date(device.lastSeen).toLocaleTimeString("de-DE")}`}</small></div><span className={device.locked?"locked":""}>{device.locked?"Gesperrt":"Aktiv"}</span>{canManageAccounts&&device.deviceId!==restaurantDeviceIdRef.current&&<button onClick={()=>void setRestaurantDeviceLock(device.deviceId,!device.locked)}>{device.locked?"Entsperren":"Sperren"}</button>}</article>)}</div></div>}
        {restaurantToolsTab==="audit"&&<div className="restaurant-audit"><h3>Aktivitätsprotokoll</h3>{restaurantAudit.map(row=><article key={row.id}><span>{new Date(row.createdAt).toLocaleString("de-DE")}</span><strong>{row.actorName||"System"}</strong><b>{row.action.replaceAll("_"," ")}</b><small>{row.entityType} {row.entityId}</small></article>)}</div>}
      </section></div>}

      {showPickupMonitor&&<div className="modal-backdrop pickup-monitor-backdrop"><section className="pickup-monitor"><button className="modal-close" onClick={()=>setShowPickupMonitor(false)}>×</button><span className="modal-kicker">ABHOLMONITOR</span><h2>Bereit zur Abholung</h2><div className="pickup-grid">{restaurantOrders.filter(o=>o.orderType==="takeaway"&&o.status==="done").map(o=><article key={o.id}><strong>{o.id.slice(-4).toUpperCase()}</strong><span>{o.tableLabel}</span><small>bereit</small></article>)}{!restaurantOrders.some(o=>o.orderType==="takeaway"&&o.status==="done")&&<p>Noch keine abholbereite Bestellung.</p>}</div></section></div>}

      {restaurantKitchenPrintOrder&&<div className="modal-backdrop kitchen-print-backdrop"><section className="kitchen-print-ticket"><button className="modal-close no-print" onClick={()=>setRestaurantKitchenPrintOrder(null)}>×</button><h2>KÜCHENBON</h2><div className="kitchen-print-meta"><strong>{restaurantKitchenPrintOrder.tableLabel}</strong><span>{new Date(restaurantKitchenPrintOrder.createdAt).toLocaleTimeString("de-DE")}</span><span>{restaurantOrderTypeLabel(restaurantKitchenPrintOrder.orderType)}</span></div>{restaurantKitchenPrintOrder.items.map((item,index)=><div className="kitchen-print-line" key={item.lineId||index}><b>{item.quantity}× {item.name}</b><span>{restaurantCourseLabel(item.course)}{item.guest?` · Person ${item.guest}`:""}</span>{item.modifiers?.length?<small>{item.modifiers.join(", ")}</small>:null}{item.note?<small>{item.note}</small>:null}</div>)}{restaurantKitchenPrintOrder.note&&<p>NOTIZ: {restaurantKitchenPrintOrder.note}</p>}<button className="no-print" onClick={()=>window.print()}>🖨 Küchenbon drucken</button></section></div>}

      {restaurantDeviceLocked&&<div className="restaurant-device-lock"><div><span>🔒</span><h1>Dieses Kassengerät wurde gesperrt</h1><p>Ein Firmen-Admin muss das Gerät in Restaurant Ultra → System wieder entsperren.</p><button onClick={logout}>Abmelden</button></div></div>}

      {showTrueRoomScan&&<div className="modal-backdrop true-roomscan-backdrop"><section className="true-roomscan-modal">
        <button className="modal-close" onClick={()=>void closeTrueRoomScan()}>×</button>
        <span className="modal-kicker">ECHTER RAUMSCAN · APPLE ROOMPLAN</span>
        <h2>Raum einmal komplett mit LiDAR filmen</h2>
        <p>Öffne diesen QR-Code mit dem LiDAR-iPhone/iPad. Die RoomScan-App misst Wände, Türen, Öffnungen und Möbel und überträgt ihre echten Positionen direkt in diesen Tischplan.</p>
        {trueRoomScanSession?<div className="true-roomscan-pair">
          <div className="true-roomscan-qr"><RoomScanPairQr value={trueRoomScanSession.deepLink}/><small>Mit der iPhone-Kamera scannen</small></div>
          <div className="true-roomscan-code"><small>PAIRING-CODE</small><strong>{trueRoomScanSession.pairCode}</strong><span>gültig bis {new Date(trueRoomScanSession.expiresAt).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})}</span><button type="button" onClick={()=>navigator.clipboard?.writeText(trueRoomScanSession.deepLink)}>Pairing-Link kopieren</button><a href={trueRoomScanSession.nativeLink||trueRoomScanSession.deepLink}>RoomScan-App öffnen</a></div>
        </div>:<div className="true-roomscan-loading">Pairing wird vorbereitet …</div>}
        <div className={`true-roomscan-status ${trueRoomScanSession?.status||"waiting"}`}><i/>{trueRoomScanMessage||"Warte auf RoomScan …"}</div>
        <div className="true-roomscan-steps"><div><b>1</b><span>QR mit LiDAR-iPhone/iPad öffnen</span></div><div><b>2</b><span>Langsam alle Wände, Tische, Küche und Theke filmen</span></div><div><b>3</b><span>Scan beenden – Grundriss erscheint hier automatisch</span></div></div>
        <div className="true-roomscan-facts"><span>✓ echte Maße</span><span>✓ echte Positionen</span><span>✓ Tisch-Erkennung</span><span>✓ Türen/Wände</span></div>
        <button className="secondary true-roomscan-cancel" disabled={trueRoomScanBusy} onClick={()=>void closeTrueRoomScan()}>Abbrechen</button>
      </section></div>}

      {restaurantScanActive&&<div className="modal-backdrop restaurant-scan-backdrop"><section className="restaurant-scan-modal"><button className="modal-close" onClick={stopRestaurantScan}>×</button><span className="modal-kicker">BROWSER-ASSISTENT · FALLBACK</span><h2>Scanpunkte manuell markieren</h2><p>{restaurantScanMessage}</p><div className="restaurant-scan-camera"><video ref={restaurantScanVideoRef} playsInline muted/><div className="restaurant-scan-angle">{Math.round(restaurantScanAngle)}°</div><div className="restaurant-scan-cross">＋</div></div><div className="restaurant-scan-capture"><button onClick={()=>captureRestaurantScanPoint("table")}>◉ Tisch erfassen</button><button onClick={()=>captureRestaurantScanPoint("kitchen")}>♨ Küche</button><button onClick={()=>captureRestaurantScanPoint("counter")}>▰ Theke</button><button onClick={()=>captureRestaurantScanPoint("entrance")}>⇥ Eingang</button></div><div className="restaurant-scan-points">{restaurantScanPoints.map(point=><span key={point.id}>{point.label} · {Math.round(point.angle)}°</span>)}</div><button className="save-form" disabled={!restaurantScanPoints.length} onClick={createLayoutFromScan}>Vorschlag als Raumplan übernehmen</button></section></div>}

      {showRestaurantProduct&&<div className="modal-backdrop"><form className="form-modal restaurant-product-modal" onSubmit={createRestaurantMenuProduct}><button type="button" className="modal-close" onClick={()=>setShowRestaurantProduct(false)}>×</button><span className="modal-kicker">RESTAURANTKARTE</span><h2>Menüartikel hinzufügen</h2><label>Name<input value={restaurantProductDraft.name} onChange={e=>setRestaurantProductDraft({...restaurantProductDraft,name:e.target.value})} placeholder="z. B. Cola, Pizza Margherita"/></label><div className="restaurant-product-fields"><label>Preis<input inputMode="decimal" value={restaurantProductDraft.price} onChange={e=>setRestaurantProductDraft({...restaurantProductDraft,price:e.target.value})} placeholder="0,00"/></label><label>Kategorie<select value={restaurantProductDraft.category} onChange={e=>setRestaurantProductDraft({...restaurantProductDraft,category:e.target.value})}><option>Speisen</option><option>Getränke</option><option>Dessert</option><option>Extras</option></select></label><label>Icon<input value={restaurantProductDraft.icon} onChange={e=>setRestaurantProductDraft({...restaurantProductDraft,icon:e.target.value})}/></label><label>Einkaufskosten<input inputMode="decimal" value={restaurantProductDraft.purchaseCost} onChange={e=>setRestaurantProductDraft({...restaurantProductDraft,purchaseCost:e.target.value})} placeholder="optional"/></label></div><label>Zutaten<input value={restaurantProductDraft.ingredients} onChange={e=>setRestaurantProductDraft({...restaurantProductDraft,ingredients:e.target.value})} placeholder="Tomate, Mozzarella, Basilikum"/></label><label>Allergene<input value={restaurantProductDraft.allergens} onChange={e=>setRestaurantProductDraft({...restaurantProductDraft,allergens:e.target.value})} placeholder="Gluten, Milch …"/></label><button className="save-form" type="submit">Menüartikel speichern</button></form></div>}

      {receipt&&<div className="modal-backdrop"><section className="receipt-preview-modal"><button className="modal-close" onClick={()=>setReceipt(null)}>×</button><ReceiptPaper receipt={receipt} settings={settings} rule={getStoreRule("Restaurant")}/></section></div>}
      {storeRulesModal}
      {showAccountManager&&<div className="modal-backdrop auth-manager-backdrop"><section className="auth-manager-modal"><button className="modal-close" onClick={()=>{setShowAccountManager(false);setEditingCompanyId(null)}}>×</button><span className="modal-kicker">KONTENVERWALTUNG</span><h2>{currentAuthUser?.role==="superadmin"?"Groß-Admin":"Firmen-Admin"}</h2><p>{currentAuthUser?.role==="superadmin"?"Verwalte Firmen, Firmenrechte, Firmen-Admins und Mitarbeiter.":`${authCompanyName(currentAuthUser?.companyId||null)} · Firmen-Admin`}</p>{currentAuthUser?.role==="superadmin"&&<><div className="company-admin-section"><h3>＋ Firma erstellen</h3><form className="company-create-form" onSubmit={createManagedCompany}><label>Firmenname<input value={companyDraft.companyName} onChange={e=>setCompanyDraft({...companyDraft,companyName:e.target.value})}/></label><label>Firmen-Admin<input value={companyDraft.displayName} onChange={e=>setCompanyDraft({...companyDraft,displayName:e.target.value})}/></label><label>Benutzername<input value={companyDraft.username} onChange={e=>setCompanyDraft({...companyDraft,username:e.target.value})}/></label><label>Passwort<input type="password" value={companyDraft.password} onChange={e=>setCompanyDraft({...companyDraft,password:e.target.value})}/></label><div className="company-permission-grid">{companyStoreChoices.map(option=><label key={option.type}><input type="checkbox" checked={companyDraft.allowedStores.includes(option.type)} onChange={()=>toggleCompanyDraftStore(option.type)}/><span>{option.icon} {option.type}</span></label>)}</div><button type="submit">Firma erstellen</button></form></div><div className="company-rights-list"><h3>Firmenrechte</h3>{authCompanies.map(company=><article key={company.id}><div><strong>{company.name}</strong><small>{(company.allowedStores||[]).join(", ")}</small></div><button onClick={()=>editCompanyPermissions(company)}>Rechte</button>{editingCompanyId===company.id&&<div className="company-rights-editor"><div className="company-permission-grid">{companyPermissionChoices(company).map(option=><label key={option.type}><input type="checkbox" checked={companyPermissionDraft.allowedStores.includes(option.type)} onChange={()=>togglePermissionStore(option.type)}/><span>{option.icon} {option.type}</span></label>)}</div><div className="company-rights-actions"><button onClick={saveCompanyPermissions}>Speichern</button><button onClick={()=>setEditingCompanyId(null)}>Abbrechen</button></div></div>}</article>)}</div></>}<form className="auth-create-user" onSubmit={createManagedAccount}>{currentAuthUser?.role==="superadmin"&&<label>Firma<select value={accountDraft.companyId} onChange={e=>setAccountDraft({...accountDraft,companyId:e.target.value})}><option value="">Firma auswählen</option>{authCompanies.map(company=><option key={company.id} value={company.id}>{company.name}</option>)}</select></label>}<label>Name<input value={accountDraft.displayName} onChange={e=>setAccountDraft({...accountDraft,displayName:e.target.value})}/></label><label>Benutzername<input value={accountDraft.username} onChange={e=>setAccountDraft({...accountDraft,username:e.target.value})}/></label><label>Passwort<input type="password" value={accountDraft.password} onChange={e=>setAccountDraft({...accountDraft,password:e.target.value})}/></label><button type="submit">＋ Konto erstellen</button></form>{authNotice&&<p className="auth-manager-notice">{authNotice}</p>}</section></div>}
    </main>;
  }

  if(storeType==="Event")return <main className="event-store-shell">{globalStatusBanner}{opsCenterModal}
    <header className="topbar event-store-topbar"><div className="brand"><div className="brand-mark"><span/><span/><span/></div><div><strong>KASSENSPIEL</strong><small>Eventkasse · {settings.storeName}</small></div></div><div className="status-pill"><i/>{eventScanStatus||"Eventkasse bereit"}</div><div className="header-actions"><button onClick={openAdManager}>📺 Werbung</button>{opsSystemButton}<button onClick={()=>setStoreType(null)}>Laden wechseln</button>{canManageAccounts&&<button onClick={openStoreRules}>⚙ Laden-Regeln</button>}{canManageAccounts&&<button onClick={()=>{setShowAccountManager(true);setAuthNotice("")}}>👥 Konten</button>}<button onClick={logout}>Abmelden</button></div></header>
    <section className="event-store-hero">
      <div><span className="modal-kicker">EVENTKASSE</span><h1>Tickets speichern & am Eingang einlösen</h1><p>Schritt 1: Tickets und Namen vorher speichern. Schritt 2: Beim Einlass erneut scannen. Ein Ticket kann normalerweise nur einmal eingelöst werden.</p></div>
      <div className="event-store-actions"><button className="save" onClick={()=>openEventScanner("save")}>＋ Tickets speichern</button><button className="redeem" onClick={()=>openEventScanner("redeem")}>✓ Einlass scannen</button></div>
    </section>
    <section className="event-store-stats">
      <article><span>🎫</span><div><small>Gesamt gespeichert</small><strong>{eventScanHistory.length}</strong></div></article>
      <article><span>🕒</span><div><small>Noch offen</small><strong>{savedEventCount}</strong></div></article>
      <article><span>✅</span><div><small>Eingelöst</small><strong>{redeemedEventCount}</strong></div></article>
      <article className={multipleRedeemCount?"warning":""}><span>⚠️</span><div><small>Mehrfach eingelöst</small><strong>{multipleRedeemCount}</strong></div></article>
    </section>
    <section className="event-store-list">
      <div className="event-store-list-head"><div><span className="modal-kicker">TICKETLISTE</span><h2>Gespeicherte Personen & Tickets</h2><p>Auf Handy/iPad nach links wischen oder direkt auf 🗑 drücken, um nur dieses eine Ticket zu löschen.</p></div><div className="event-list-legend"><span className="saved">Gespeichert</span><span className="redeemed">Eingelöst</span></div></div>
      <div className="event-store-ticket-list">{renderEventRows()}</div>
    </section>
    {eventScannerOverlay}
    {duplicateEventOverlay}
    {storeRulesModal}
    {showAccountManager&&canManageAccounts&&<div className="modal-backdrop auth-manager-backdrop"><section className="auth-manager-modal"><button className="modal-close" onClick={()=>setShowAccountManager(false)}>×</button><span className="modal-kicker">KONTOVERWALTUNG</span><h2>{currentAuthUser?.role==="superadmin"?"Alle Konten verwalten":"Mitarbeiter verwalten"}</h2><p>{currentAuthUser?.role==="superadmin"?"Groß-Admin: alle Firmen, Firmen-Admins und Mitarbeiter.":`${authCompanyName(currentAuthUser?.companyId||null)} · Firmen-Admin`}</p>{currentAuthUser?.role==="superadmin"&&<><div className="company-admin-section"><h3>＋ Firma erstellen</h3><form className="company-create-form" onSubmit={createManagedCompany}><label>Firmenname<input value={companyDraft.companyName} onChange={e=>setCompanyDraft({...companyDraft,companyName:e.target.value})} placeholder="z. B. Event GmbH"/></label><label>Firmen-Admin<input value={companyDraft.displayName} onChange={e=>setCompanyDraft({...companyDraft,displayName:e.target.value})} placeholder="Name"/></label><label>Benutzername<input value={companyDraft.username} onChange={e=>setCompanyDraft({...companyDraft,username:e.target.value})} placeholder="Benutzername"/></label><label>Passwort<input type="password" value={companyDraft.password} onChange={e=>setCompanyDraft({...companyDraft,password:e.target.value})} placeholder="Mindestens 4 Zeichen"/></label><div className="company-permission-box"><strong>Welche Kassen darf die Firma benutzen?</strong><div className="company-permission-grid">{companyStoreChoices.map(option=><label key={option.type}><input type="checkbox" checked={companyDraft.allowedStores.includes(option.type)} onChange={()=>toggleCompanyDraftStore(option.type)}/><span>{option.icon} {option.type}</span></label>)}</div><label className="company-custom-name">Eigener Laden nur für diese Firma<input value={companyDraft.customStoreName} onChange={e=>setCompanyDraft({...companyDraft,customStoreName:e.target.value})} placeholder="optional, z. B. Schulkiosk"/></label><label className="company-custom-toggle"><input type="checkbox" checked={companyDraft.allowCustomStore} onChange={e=>setCompanyDraft({...companyDraft,allowCustomStore:e.target.checked})}/><span>Firma darf später weitere eigene Läden erstellen</span></label></div><button type="submit">Firma + Firmen-Admin erstellen</button></form></div><div className="company-rights-list"><h3>Firmenrechte</h3>{authCompanies.map(company=><article key={company.id}><div><strong>{company.name}</strong><small>{company.code} · {(company.allowedStores||[]).join(", ")||"keine Kasse"}</small></div><button onClick={()=>editCompanyPermissions(company)}>Rechte</button>{editingCompanyId===company.id&&<div className="company-rights-editor"><div className="company-permission-grid">{companyPermissionChoices(company).map(option=><label key={option.type}><input type="checkbox" checked={companyPermissionDraft.allowedStores.includes(option.type)} onChange={()=>togglePermissionStore(option.type)}/><span>{option.icon} {option.type}</span></label>)}</div><label className="company-custom-toggle"><input type="checkbox" checked={companyPermissionDraft.allowCustomStore} onChange={e=>setCompanyPermissionDraft({...companyPermissionDraft,allowCustomStore:e.target.checked})}/><span>Weitere eigene Läden erlauben</span></label><div className="company-rights-actions"><button onClick={saveCompanyPermissions}>Speichern</button><button onClick={()=>setEditingCompanyId(null)}>Abbrechen</button></div></div>}</article>)}</div></>}<form className="auth-create-user" onSubmit={createManagedAccount}>{currentAuthUser?.role==="superadmin"&&<label>Firma<select value={accountDraft.companyId} onChange={e=>setAccountDraft({...accountDraft,companyId:e.target.value})}><option value="">Firma auswählen</option>{authCompanies.map(c=><option value={c.id} key={c.id}>{c.name} · {c.code}</option>)}</select></label>}<label>Name<input value={accountDraft.displayName} onChange={e=>setAccountDraft({...accountDraft,displayName:e.target.value})} placeholder="Anzeigename"/></label><label>Benutzername<input value={accountDraft.username} onChange={e=>setAccountDraft({...accountDraft,username:e.target.value})} placeholder="Benutzername"/></label><label>Passwort<input type="password" value={accountDraft.password} onChange={e=>setAccountDraft({...accountDraft,password:e.target.value})} placeholder="Mindestens 4 Zeichen"/></label>{currentAuthUser?.role==="superadmin"&&<label>Rolle<select value={accountDraft.role} onChange={e=>setAccountDraft({...accountDraft,role:e.target.value as AuthRole})}><option value="employee">Mitarbeiter</option><option value="company_admin">Firmen-Admin</option></select></label>}<button type="submit">＋ Konto erstellen</button></form>{authNotice&&<p className="auth-manager-notice">{authNotice}</p>}<div className="auth-account-list">{visibleManagedUsers.filter(u=>u.id!=="global-admin").map(u=><article key={u.id}><div><strong>{u.displayName}</strong><small>@{u.username} · {u.role==="company_admin"?"Firmen-Admin":"Mitarbeiter"}{currentAuthUser?.role==="superadmin"?` · ${authCompanyName(u.companyId)}`:""}</small></div><span className={u.active?"account-active":"account-blocked"}>{u.active?"Aktiv":"Gesperrt"}</span><div className="auth-account-actions"><button onClick={()=>resetManagedPassword(u.id)}>Passwort</button><button onClick={()=>toggleManagedAccount(u.id)}>{u.active?"Sperren":"Aktivieren"}</button><button className="danger" onClick={()=>deleteManagedAccount(u.id)}>Löschen</button></div></article>)}{visibleManagedUsers.filter(u=>u.id!=="global-admin").length===0&&<p className="auth-empty">Noch keine Konten vorhanden.</p>}</div></section></div>}
  </main>;

  return <main className="pos-shell">{globalStatusBanner}{opsCenterModal}
    <header className="topbar"><div className="brand"><div className="brand-mark"><span/><span/><span/></div><div><strong>KASSENSPIEL</strong><small>{storeType} · {settings.storeName}</small></div></div><div className="status-pill"><i/>{notice}</div><div className="header-actions"><span className="customer-cashier-live">● LIVE-SENDUNG</span><button className="customer-display-open" onClick={openCustomerDisplay}>▣ Kundenmodus</button><button onClick={openReceiptScanner}>▦ Bon scannen</button><button onClick={()=>setShowHistory(true)}>▤ Bons ({receiptHistory.length})</button><button onClick={openAdManager}>📺 Werbung</button>{opsSystemButton}<button onClick={()=>{setStoreDraft(settings.storeName);setLogoDraft(settings.logo);setShowSettings(true)}}>⚙ Bon & Laden</button>{canManageAccounts&&<button onClick={openStoreRules}>⚙ Laden-Regeln</button>}<button onClick={()=>setStoreType(null)}>Laden wechseln</button>{canManageAccounts&&<button onClick={()=>{setShowAccountManager(true);setAuthNotice("")}}>👥 Konten</button>}<button onClick={logout}>Abmelden</button></div></header>
    <section className="dashboard-strip"><div><span className="metric-icon green">↗</span><p><small>Tagesumsatz</small><strong>{money(sales)}</strong></p></div><div><span className="metric-icon blue">▤</span><p><small>Vorgänge heute</small><strong>{transactions}</strong></p></div><div><span className="metric-icon orange">◷</span><p><small>Aktuelle Uhrzeit</small><strong>{clock}</strong></p></div><div className="dashboard-actions"><button onClick={()=>setShowHistory(true)}>▤ Käufe & Bons</button><button className="coupon-button" onClick={()=>setShowCoupons(true)}>🏷 Angebote & Coupons</button><button className="camera-product-button" onClick={()=>startScanner("new")}>▣ Barcode für Artikel</button><button className="new-product-button" onClick={openNewProductForm}>＋ Neuer Artikel</button><button onClick={()=>{setSales(0);setTransactions(0);setNotice("Neuer Kassentag gestartet")}}>↻ Neuer Kassentag</button></div></section>
    <div className="workspace"><section className="catalog-panel"><div className="scan-row"><label className="search-box"><span>⌕</span><input aria-label="Produkte suchen" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Produkt suchen …"/></label><div className="barcode-controls"><label className="barcode-box"><span>▥</span><input aria-label="Barcode oder Coupon eingeben" value={barcode} onChange={e=>setBarcode(e.target.value)} onKeyDown={e=>e.key==="Enter"&&scan()} placeholder="Barcode oder Coupon-Code"/><button onClick={scan}>Eingeben</button></label><button className="camera-scan-button" onClick={()=>startScanner("mde")} aria-label="MDE Barcode mit Kamera scannen">▣ MDE-SCAN</button></div></div><nav className="categories">{categories.map(c=><button key={c} className={category===c?"active":""} onClick={()=>setCategory(c)}>{c}</button>)}</nav><div className="product-header"><h1>Produkte</h1><span>{visibleProducts.length} Artikel</span><button onClick={openNewProductForm}>＋ Artikel erstellen</button></div><div className="product-grid">{visibleProducts.map(p=><button className="product-card" key={p.id} onClick={()=>addProduct(p)}><span className="product-visual" style={{background:p.color}}><span className="product-fallback" aria-hidden="true">{p.icon}</span>{p.image&&<img src={p.image} alt="" onError={e=>{e.currentTarget.style.display="none"}}/>}</span><span className="product-copy"><strong>{p.name}</strong><small>{p.unit} · #{p.barcode}</small><b>{money(p.price)}</b><em className={(p.stock||0)>0?"stock-ok":"stock-out"}>{(p.stock||0)>0?`${p.stock} verfügbar`:"Nicht verfügbar"}</em></span><span className="edit-product-price" role="button" tabIndex={0} title="Produkt bearbeiten" aria-label="Produkt bearbeiten" onClick={e=>{e.stopPropagation();openProductEditor(p)}} onKeyDown={e=>{if(e.key==="Enter"){e.stopPropagation();openProductEditor(p)}}}>✎</span><span className="add">+</span></button>)}{!visibleProducts.length&&<div className="empty-products">Kein Produkt gefunden.</div>}</div></section>
      <aside className="cart-panel"><div className="cart-title"><div><h2>Aktueller Einkauf</h2><span>{itemCount} Artikel</span></div>{cart.length>0&&<button onClick={()=>setCart([])}>Leeren</button>}</div><div className="cart-list">{cart.length===0?<div className="empty-cart"><div>🛒</div><h3>Noch keine Artikel</h3><p>Wähle links ein Produkt oder gib einen Barcode ein.</p></div>:cart.map(i=><div className="cart-item" key={i.id}><span className="cart-icon" style={{background:i.color}}><span aria-hidden="true">{i.icon}</span>{i.image&&<img src={i.image} alt="" onError={e=>{e.currentTarget.style.display="none"}}/>}</span><div className="cart-name"><strong>{i.name}</strong><small>{money(i.price)} / {i.unit}</small>{measureData(i.baseUnit||i.unit)&&<button className="measure-item-button" onClick={()=>openMeasure(i)}>⚖ Menge/Gewicht eingeben</button>}</div><div className="quantity"><button onClick={()=>changeQuantity(i.id,-1)}>−</button><b>{i.quantity}</b><button onClick={()=>changeQuantity(i.id,1)}>+</button></div><strong className="line-total">{money(i.price*i.quantity)}</strong></div>)}</div><div className="checkout"><div className="summary"><p><span>Zwischensumme</span><strong>{money(subtotal)}</strong></p><p><span>Enthaltene MwSt. (19 %)</span><span>{money(tax)}</span></p></div><div className="grand-total"><span>Gesamt</span><strong>{money(subtotal)}</strong></div>{activeStoreRule.cardPayment?<button className="pay-button" disabled={!cart.length} onClick={()=>openPayment("card")}><span>▣</span> Mit Karte zahlen</button>:<div className="card-payment-disabled"><span>▣</span><strong>Keine Kartenzahlung</strong><small>Für diesen Laden vom Admin deaktiviert</small></div>}<button className="cash-button" disabled={!cart.length} onClick={()=>openPayment("cash")}><span>€</span> Bar bezahlen</button></div></aside></div>

    <nav className="mobile-pos-dock" aria-label="Mobile Kassenbedienung"><button onClick={()=>startScanner("mde")}><span>▥</span><b>Scannen</b></button><button onClick={()=>document.querySelector(".cart-panel")?.scrollIntoView({behavior:"smooth"})}><span>🛒</span><b>Warenkorb</b><em>{cart.reduce((sum,item)=>sum+item.quantity,0)}</em></button><button className="mobile-pay" disabled={!cart.length} onClick={()=>openPayment(activeStoreRule.cardPayment?"card":"cash")}><span>€</span><b>{activeStoreRule.cardPayment?"Bezahlen":"Bar zahlen"}</b></button></nav>

    {showAccountManager&&canManageAccounts&&<div className="modal-backdrop auth-manager-backdrop"><section className="auth-manager-modal"><button className="modal-close" onClick={()=>setShowAccountManager(false)}>×</button><span className="modal-kicker">KONTOVERWALTUNG</span><h2>{currentAuthUser?.role==="superadmin"?"Alle Konten verwalten":"Mitarbeiter verwalten"}</h2><p>{currentAuthUser?.role==="superadmin"?"Groß-Admin: alle Firmen, Firmen-Admins und Mitarbeiter.":`${authCompanyName(currentAuthUser?.companyId||null)} · Firmen-Admin`}</p>{currentAuthUser?.role==="superadmin"&&<><div className="company-admin-section"><h3>＋ Firma erstellen</h3><form className="company-create-form" onSubmit={createManagedCompany}><label>Firmenname<input value={companyDraft.companyName} onChange={e=>setCompanyDraft({...companyDraft,companyName:e.target.value})} placeholder="z. B. Event GmbH"/></label><label>Firmen-Admin<input value={companyDraft.displayName} onChange={e=>setCompanyDraft({...companyDraft,displayName:e.target.value})} placeholder="Name"/></label><label>Benutzername<input value={companyDraft.username} onChange={e=>setCompanyDraft({...companyDraft,username:e.target.value})} placeholder="Benutzername"/></label><label>Passwort<input type="password" value={companyDraft.password} onChange={e=>setCompanyDraft({...companyDraft,password:e.target.value})} placeholder="Mindestens 4 Zeichen"/></label><div className="company-permission-box"><strong>Welche Kassen darf die Firma benutzen?</strong><div className="company-permission-grid">{companyStoreChoices.map(option=><label key={option.type}><input type="checkbox" checked={companyDraft.allowedStores.includes(option.type)} onChange={()=>toggleCompanyDraftStore(option.type)}/><span>{option.icon} {option.type}</span></label>)}</div><label className="company-custom-name">Eigener Laden nur für diese Firma<input value={companyDraft.customStoreName} onChange={e=>setCompanyDraft({...companyDraft,customStoreName:e.target.value})} placeholder="optional, z. B. Schulkiosk"/></label><label className="company-custom-toggle"><input type="checkbox" checked={companyDraft.allowCustomStore} onChange={e=>setCompanyDraft({...companyDraft,allowCustomStore:e.target.checked})}/><span>Firma darf später weitere eigene Läden erstellen</span></label></div><button type="submit">Firma + Firmen-Admin erstellen</button></form></div><div className="company-rights-list"><h3>Firmenrechte</h3>{authCompanies.map(company=><article key={company.id}><div><strong>{company.name}</strong><small>{company.code} · {(company.allowedStores||[]).join(", ")||"keine Kasse"}</small></div><button onClick={()=>editCompanyPermissions(company)}>Rechte</button>{editingCompanyId===company.id&&<div className="company-rights-editor"><div className="company-permission-grid">{companyStoreChoices.map(option=><label key={option.type}><input type="checkbox" checked={companyPermissionDraft.allowedStores.includes(option.type)} onChange={()=>togglePermissionStore(option.type)}/><span>{option.icon} {option.type}</span></label>)}</div><label className="company-custom-toggle"><input type="checkbox" checked={companyPermissionDraft.allowCustomStore} onChange={e=>setCompanyPermissionDraft({...companyPermissionDraft,allowCustomStore:e.target.checked})}/><span>Weitere eigene Läden erlauben</span></label><div className="company-rights-actions"><button onClick={saveCompanyPermissions}>Speichern</button><button onClick={()=>setEditingCompanyId(null)}>Abbrechen</button></div></div>}</article>)}</div></>}<form className="auth-create-user" onSubmit={createManagedAccount}>{currentAuthUser?.role==="superadmin"&&<label>Firma<select value={accountDraft.companyId} onChange={e=>setAccountDraft({...accountDraft,companyId:e.target.value})}><option value="">Firma auswählen</option>{authCompanies.map(c=><option value={c.id} key={c.id}>{c.name} · {c.code}</option>)}</select></label>}<label>Name<input value={accountDraft.displayName} onChange={e=>setAccountDraft({...accountDraft,displayName:e.target.value})} placeholder="Anzeigename"/></label><label>Benutzername<input value={accountDraft.username} onChange={e=>setAccountDraft({...accountDraft,username:e.target.value})} placeholder="Benutzername"/></label><label>Passwort<input type="password" value={accountDraft.password} onChange={e=>setAccountDraft({...accountDraft,password:e.target.value})} placeholder="Mindestens 4 Zeichen"/></label>{currentAuthUser?.role==="superadmin"&&<label>Rolle<select value={accountDraft.role} onChange={e=>setAccountDraft({...accountDraft,role:e.target.value as AuthRole})}><option value="employee">Mitarbeiter</option><option value="company_admin">Firmen-Admin</option></select></label>}<button type="submit">＋ Konto erstellen</button></form>{authNotice&&<p className="auth-manager-notice">{authNotice}</p>}<div className="auth-account-list">{visibleManagedUsers.filter(u=>u.id!=="global-admin").map(u=><article key={u.id}><div><strong>{u.displayName}</strong><small>@{u.username} · {u.role==="company_admin"?"Firmen-Admin":"Mitarbeiter"}{currentAuthUser?.role==="superadmin"?` · ${authCompanyName(u.companyId)}`:""}</small></div><span className={u.active?"account-active":"account-blocked"}>{u.active?"Aktiv":"Gesperrt"}</span><div className="auth-account-actions"><button onClick={()=>resetManagedPassword(u.id)}>Passwort</button><button onClick={()=>toggleManagedAccount(u.id)}>{u.active?"Sperren":"Aktivieren"}</button><button className="danger" onClick={()=>deleteManagedAccount(u.id)}>Löschen</button></div></article>)}{visibleManagedUsers.filter(u=>u.id!=="global-admin").length===0&&<p className="auth-empty">Noch keine Konten vorhanden.</p>}</div></section></div>}

    {storeRulesModal}

    {payment&&<div className="modal-backdrop"><div className="payment-modal"><button className="modal-close" onClick={()=>{setPayment(null);setPaymentAmount("");setPaymentCoupon(null);setPaymentCouponCode("");setCash("")}}>×</button><div className={`payment-symbol ${payment}`}>{payment==="card"?"▣":"€"}</div><p className="eyebrow">{payment==="card"?"Kartenzahlung":"Barzahlung"}</p><div className="payment-total-entry"><label>Zu zahlender Betrag</label><div><input autoFocus inputMode="decimal" value={paymentAmount} onChange={e=>{setPaymentAmount(e.target.value);setPaymentCoupon(null);setPaymentCouponError("")}} placeholder="0,00"/><span>€</span></div><small>Warenkorb ursprünglich: {money(subtotal)} · Betrag kann geändert werden</small></div><div className={`payment-coupon-entry ${paymentCoupon?"applied":""}`}><label>Zeitungscoupon des Kunden einlösen</label><div><input value={paymentCouponCode} onChange={e=>setPaymentCouponCode(e.target.value)} placeholder="Gedruckten Coupon-Code eingeben" disabled={!!paymentCoupon}/><button onClick={activatePaymentCoupon} disabled={!!paymentCoupon||!paymentCouponCode.trim()}>{paymentCoupon?"✓ Eingelöst":"Einlösen"}</button></div><button className="scan-newspaper-coupon" onClick={()=>startScanner("coupon")} disabled={!!paymentCoupon}>▣ Barcode auf dem Zeitungscoupon scannen</button>{paymentCoupon?<small>− {money(paymentCoupon.amount)} · {paymentCoupon.label}</small>:paymentCouponError&&<small className="error">{paymentCouponError}</small>}</div><h2>{money(payableTotal)}</h2>{payment==="card"?<div className="terminal"><span className="waves">)))</span><strong>{money(payableTotal)} – Karte auflegen</strong><small>Simulation – keine echte Zahlung</small></div>:<div className="cash-entry"><label>Vom Kunden gegeben<input inputMode="decimal" value={cash} onChange={e=>setCash(e.target.value)} placeholder="0,00"/><span>€</span></label><div><span>Rückgeld</span><strong>{money(change)}</strong></div><div className="quick-cash">{[5,10,20,50].map(a=><button onClick={()=>setCash(String(a))} key={a}>{a} €</button>)}</div></div>}<button className="complete-button" onClick={completePayment}>Zahlung abschließen & Bon ansehen</button></div></div>}

    {measuringItem&&<div className="modal-backdrop measure-backdrop"><form className="form-modal measure-modal" onSubmit={saveMeasuredAmount}><button type="button" className="modal-close" onClick={()=>setMeasuringItem(null)}>×</button><span className="modal-kicker">WAAGE / MENGENEINGABE</span><h2>{measuringItem.name}</h2><p>Grundpreis: {money(measuringItem.basePrice??measuringItem.price)} für {measuringItem.baseUnit||measuringItem.unit}. Gib die tatsächlich gekaufte Menge ein.</p><div className="measure-step">1. Gewicht oder Menge eintippen</div><div className="measure-input-row"><label>Menge<input autoFocus inputMode="decimal" value={measureAmount} onChange={e=>setMeasureAmount(e.target.value)} placeholder="z. B. 1,5"/></label><label>Einheit<select value={measureUnit} onChange={e=>setMeasureUnit(e.target.value)}>{measureUnits(measureData(measuringItem.baseUnit||measuringItem.unit)?.group).map(unit=><option key={unit}>{unit}</option>)}</select></label></div><div className="measure-live-total"><span>Automatisch berechneter Preis</span><strong>{measurePreview===null?"–":money(measurePreview)}</strong></div><div className="measure-example">Beispiel: Tomaten 500 g für 2,49 € → 1,5 kg kostet automatisch 7,47 €.</div><button className="save-form" disabled={measurePreview===null}>2. Menge übernehmen & Preis speichern</button></form></div>}

    {eventScannerOverlay}
    {duplicateEventOverlay}

    {showReceiptScanner&&<div className="modal-backdrop receipt-scanner-backdrop"><section className="receipt-scanner-modal">
      <button className="modal-close" onClick={stopReceiptScanner}>×</button>
      <span className="modal-kicker">BON-SCANNER</span>
      <h2>Bon-Barcode oder QR-Code scannen</h2>
      <p>Halte den Code vom Kassenbon in den Rahmen. Der zugehörige digitale Bon wird automatisch geöffnet.</p>
      <div className="camera-view receipt-camera-view"><video ref={receiptVideoRef} playsInline muted/><div className="scan-frame"><i/><i/><i/><i/><span/></div><small>QR-Code oder Code 128</small></div>
      {receiptScannerError&&<p className="scanner-error">{receiptScannerError}</p>}
      <div className="manual-scan"><label>Oder Bon-Code eingeben<input value={receiptManualCode} onChange={e=>setReceiptManualCode(e.target.value)} placeholder="Bonnummer oder Barcode"/></label><button disabled={!receiptManualCode.trim()} onClick={()=>acceptReceiptScan(receiptManualCode)}>Bon öffnen</button></div>
    </section></div>}

    {scannerMode&&<div className="modal-backdrop scanner-backdrop"><section className="scanner-modal"><button className="modal-close" onClick={stopScanner}>×</button><span className="modal-kicker">AUTOMATISCHER BLITZSCANNER</span><h2>{scannerMode==="coupon"?"Zeitungscoupon scannen":scannerMode==="mde"?"MDE-Produktabfrage":scannerMode==="checkout"?"Produkt scannen":"Barcode für neuen Artikel"}</h2><p>{scannerMode==="coupon"?"Halte den gedruckten Barcode des Kunden in den Rahmen. Der Rabatt wird automatisch übernommen.":scannerMode==="mde"?"Barcode nur in den grünen Rahmen halten. Preis und Lagerbestand erscheinen sofort – ohne Knopfdruck.":scannerMode==="checkout"?"Halte den Produktbarcode ruhig in den grünen Rahmen. Nach dem Bip landet der Artikel im Warenkorb.":"Halte den Barcode in den Rahmen. Danach kannst du Name und Preis festlegen."}</p><div className="camera-view"><video ref={videoRef} playsInline muted/><div className="scan-frame"><i/><i/><i/><i/><span/></div><small>⚡ Automatik aktiv · Barcode vollständig in den Rahmen</small></div>{scannerError&&<p className="scanner-error">{scannerError}</p>}{scanSnapStatus&&<p className="scan-snap-status">{scanSnapStatus}</p>}<div className="scan-help">Kein Knopf nötig: Kamera und zweite Erkennung prüfen fortlaufend jeden Barcode.</div><div className="manual-scan"><label>Oder Code manuell eingeben<input value={barcode} onChange={e=>setBarcode(e.target.value)} placeholder={scannerMode==="coupon"?"Code vom Zeitungscoupon":"Barcode-Nummer"}/></label><button disabled={!barcode.trim()} onClick={()=>acceptScannedBarcode(barcode.trim(),scannerMode)}>Übernehmen & Bip</button></div></section></div>}

    {mdeProduct&&<div className="modal-backdrop mde-product-backdrop"><section className="mde-product-modal"><button className="modal-close" onClick={()=>setMdeProduct(null)}>×</button><span className="modal-kicker">MDE · PRODUKT GEFUNDEN</span><div className="mde-product-head"><div className="mde-product-image" style={{background:mdeProduct.color}}>{mdeProduct.image?<img src={mdeProduct.image} alt={mdeProduct.name}/>:mdeProduct.icon}</div><div><h2>{mdeProduct.name}</h2><strong>{money(mdeProduct.price)}</strong><small>Barcode {mdeProduct.barcode}</small></div></div><div className="mde-product-facts"><p><span>Lagerbestand</span><b>{mdeProduct.stock||0} {mdeProduct.unit}</b></p><p><span>Verfügbarkeit</span><b className={(mdeProduct.stock||0)>0?"available":"unavailable"}>{(mdeProduct.stock||0)>0?"Sofort verfügbar":"Nicht verfügbar"}</b></p><p><span>Kategorie</span><b>{mdeProduct.category}</b></p><p><span>Laden</span><b>{storeType}</b></p></div><div className="mde-product-actions"><button onClick={()=>{setMdeProduct(null);startScanner("mde")}}>▣ Nächstes Produkt</button><button className="primary" disabled={(mdeProduct.stock||0)<=0} onClick={()=>{addProduct(mdeProduct);setMdeProduct(null);setNotice(`${mdeProduct.name} zum Kunden-Einkauf hinzugefügt`)}}>＋ Zum Einkauf</button><button className="pay" disabled={!cart.length} onClick={()=>{setMdeProduct(null);openPayment(activeStoreRule.cardPayment?"card":"cash")}}>€ Jetzt bezahlen</button></div></section></div>}

    {editingProduct&&<div className="modal-backdrop price-edit-backdrop"><form className="form-modal price-edit-modal" onSubmit={saveProductPrice}><button type="button" className="modal-close" onClick={()=>setEditingProduct(null)}>×</button><span className="modal-kicker">ARTIKELVERWALTUNG</span><h2>Produkt bearbeiten</h2><div className="product-photo-field">{editingProduct.image&&<div className="product-photo-preview"><img src={editingProduct.image} alt={editingProduct.name}/><button type="button" onClick={()=>setEditingProduct({...editingProduct,image:""})}>Bild entfernen</button></div>}<label className="settings-name">Produktbild hochladen<input type="file" accept="image/*" onChange={e=>loadEditedProductImage(e.target.files?.[0])}/></label></div><label className="settings-name">Produktname<input required value={editingProduct.name} onChange={e=>setEditingProduct({...editingProduct,name:e.target.value})}/></label><label className="settings-name">Menge und Einheit (z. B. 500 g)<input required value={editingProduct.unit} onChange={e=>setEditingProduct({...editingProduct,unit:e.target.value})}/></label><label className="settings-name">Kategorie<input required value={editingProduct.category} onChange={e=>setEditingProduct({...editingProduct,category:e.target.value})}/></label><label className="settings-name">Barcode<input required value={editingProduct.barcode} onChange={e=>setEditingProduct({...editingProduct,barcode:e.target.value})}/></label><label className="settings-name">Verkaufspreis in €<input required inputMode="decimal" value={editPrice} onChange={e=>setEditPrice(e.target.value)}/></label><label className="settings-name">Lagerbestand<input required type="number" min="0" step="any" value={editingProduct.stock??""} onChange={e=>setEditingProduct({...editingProduct,stock:e.target.value===""?undefined:Number(e.target.value)})}/></label><button className="save-form">Änderungen speichern</button><button type="button" className="ops-danger-button" onClick={()=>{const original=allProducts.find(p=>p.id===editingProduct.id);if(original)void trashCustomProduct(original)}}>🗑 Produkt löschen</button></form></div>}

    {showCoupons&&<div className="modal-backdrop coupon-backdrop"><section className="coupon-modal"><button className="modal-close" onClick={()=>{setShowCoupons(false);setCouponError("")}}>×</button><span className="modal-kicker">ANGEBOTE & COUPONS</span><h2>Rabatt-Code erstellen</h2><p>Der Code kann eingetippt oder als Barcode gescannt werden. Der Rabatt wird einmal vom Einkauf abgezogen.</p><form className="coupon-form" onSubmit={createCoupon}><label>Coupon-Code<input value={couponDraft.code} onChange={e=>setCouponDraft({...couponDraft,code:e.target.value})} placeholder="z. B. ANGEBOT5"/></label><label>Name des Angebots<input value={couponDraft.label} onChange={e=>setCouponDraft({...couponDraft,label:e.target.value})} placeholder="Sommer-Angebot"/></label><label>Rabatt in €<input inputMode="decimal" value={couponDraft.amount} onChange={e=>setCouponDraft({...couponDraft,amount:e.target.value})} placeholder="5,00"/></label>{couponError&&<p className="product-form-error">{couponError}</p>}<button className="save-form">Coupon speichern</button></form><div className="coupon-list">{coupons.length===0?<p>Noch keine Coupons erstellt.</p>:coupons.map(c=><article key={c.id}><span>🏷️</span><div><strong>{c.label}</strong><small>Code: {c.code}</small></div><b>− {money(c.amount)}</b><button onClick={()=>setCoupons(current=>current.map(item=>item.id===c.id?{...item,active:!item.active}:item))}>{c.active?"Aktiv":"Aus"}</button><button className="coupon-delete" onClick={()=>setCoupons(current=>current.filter(item=>item.id!==c.id))}>Löschen</button></article>)}</div></section></div>}

    {showProduct&&<div className="modal-backdrop"><form className="form-modal" onSubmit={createProduct}><button type="button" className="modal-close" onClick={()=>{setShowProduct(false);setProductError("");stopProductCamera()}}>×</button><span className="modal-kicker">ARTIKELVERWALTUNG</span><h2>Neuen Artikel erstellen</h2><p>Ohne eigenes Foto sucht die Kasse beim Speichern automatisch ein passendes Bild zum Artikelnamen.</p><div className="product-photo-field">{newProduct.image?<div className="product-photo-preview"><img src={newProduct.image} alt="Neues Produkt"/><button type="button" onClick={()=>setNewProduct({...newProduct,image:""})}>Bild entfernen</button></div>:<div className="product-photo-actions"><label>↥ Bild hochladen<input type="file" accept="image/*" onChange={e=>loadProductImage(e.target.files?.[0])}/></label><button type="button" onClick={startProductCamera}>◉ Kamera öffnen & Foto machen</button><button type="button" className="auto-product-image" disabled={autoImageLoading} onClick={chooseAutomaticProductImage}>{autoImageLoading?"Bild wird gesucht …":"✨ Passendes Bild automatisch suchen"}</button></div>}</div><div className="form-grid"><label className="wide">Artikelname<input autoFocus value={newProduct.name} onChange={e=>setNewProduct({...newProduct,name:e.target.value})} placeholder="z. B. Ayran"/></label><label>Preis in €<input inputMode="decimal" value={newProduct.price} onChange={e=>setNewProduct({...newProduct,price:e.target.value})} placeholder="1,49"/></label><label>Menge<input inputMode="decimal" value={newProduct.amount} onChange={e=>setNewProduct({...newProduct,amount:e.target.value})} placeholder="z. B. 500"/></label><label>Maßeinheit<select value={newProduct.measure} onChange={e=>setNewProduct({...newProduct,measure:e.target.value})}><option>Stück</option><option>Liter</option><option value="L">L</option><option>ml</option><option>kg</option><option>g</option><option>m</option><option>cm</option><option>mm</option><option>Packung</option><option>Karton</option><option>Set</option></select></label><label>Barcode<input inputMode="numeric" value={newProduct.barcode} onChange={e=>setNewProduct({...newProduct,barcode:e.target.value.replace(/\D/g,"").slice(0,13)})} placeholder="wird automatisch erzeugt"/><small>Für neue Artikel automatisch als gültiger EAN-13-Code.</small></label><label>Symbol (falls kein Bild)<input value={newProduct.icon} onChange={e=>setNewProduct({...newProduct,icon:e.target.value})} placeholder="📦"/></label><label>Lagerbestand<input inputMode="numeric" value={newProduct.stock} onChange={e=>setNewProduct({...newProduct,stock:e.target.value})} placeholder="25"/></label><label className="wide">Kategorie<input value={newProduct.category} onChange={e=>setNewProduct({...newProduct,category:e.target.value})} placeholder="Eigene Artikel"/></label></div>{newProduct.barcode&&<ProductBarcodePreview value={newProduct.barcode}/>} {productError&&<p className="product-form-error" role="alert">{productError}</p>}<button type="submit" className="save-form" disabled={autoImageLoading}>{autoImageLoading?"Passendes Bild wird gesucht …":"Artikel jetzt speichern"}</button></form></div>}

    {showPhotoCamera&&<div className="modal-backdrop product-camera-backdrop"><section className="product-camera-modal"><button className="modal-close" onClick={stopProductCamera}>×</button><span className="modal-kicker">PRODUKTFOTO</span><h2>Produkt fotografieren</h2><p>Halte das Produkt mittig vor die Kamera und drücke den Auslöser.</p>{photoCameraError?<p className="scanner-error">{photoCameraError}</p>:<div className="product-camera-view"><video ref={productVideoRef} playsInline muted/><div className="photo-guide"/></div>}<div className="product-camera-actions"><button type="button" className="secondary" onClick={stopProductCamera}>Abbrechen</button><button type="button" className="shutter-button" disabled={!!photoCameraError} onClick={captureProductPhoto}><span/> Foto aufnehmen</button></div></section></div>}

    {showAdManager&&<div className="modal-backdrop ad-manager-backdrop"><section className="ad-manager-modal advanced">
      <button className="modal-close" onClick={()=>setShowAdManager(false)}>×</button>
      <span className="modal-kicker">KUNDENANZEIGE · MEDIENSTEUERUNG</span>
      <h2>Werbung, Videos & Ton</h2>
      <p>Lade Bilder und Videos direkt vom Gerät hoch oder nutze einen YouTube-Link. Jede Szene kann ihre eigene Dauer und Lautstärke haben. Ein Video-Ton kann auf Wunsch weiterlaufen, während schon die nächsten Bilder gezeigt werden.</p>

      <div className="ad-manager-top">
        <label className="ad-manager-store">Neue Werbung für<select value={adTargetStore} onChange={e=>setAdTargetStore(e.target.value)}>{adTargetStoreOptions.map(store=><option key={store} value={store}>{store==="Alle"?"Alle meine Läden":store}</option>)}</select></label>
        <label className="personal-ad-toggle ad-manager-auto"><input type="checkbox" checked={adPreferences.autoProducts} onChange={e=>void setAutoProductAds(e.target.checked)}/><span>Verkaufsprodukte automatisch mitbewerben</span></label>
      </div>

      <div className="ad-manager-add-grid">
        <label className={`personal-ad-upload ad-device-upload ${adMediaLoading?"loading":""}`}><input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime" disabled={adMediaLoading||adPreferences.media.length>=30} onChange={e=>{void uploadAdMedia(e.target.files);e.currentTarget.value=""}}/><span>＋</span><strong>{adMediaLoading?"Wird hochgeladen …":"Foto / Video vom Gerät"}</strong><small>Galerie, Dateien oder Kamera-Clip · PNG/JPG/GIF/MP4/WebM/MOV · max. 50 MB</small></label>
        <div className="ad-url-card"><strong>▶ YouTube / Video-Link</strong><small>Optional – du musst keinen YouTube-Link benutzen.</small><input value={adUrlName} onChange={e=>setAdUrlName(e.target.value)} placeholder="Name, z. B. Matcha Werbung"/><input value={adUrlDraft} onChange={e=>setAdUrlDraft(e.target.value)} placeholder="https://youtu.be/... oder .mp4"/><button type="button" disabled={adMediaLoading||!adUrlDraft.trim()||adPreferences.media.length>=30} onClick={()=>void addAdVideoUrl()}>Video-Link hinzufügen</button></div>
      </div>

      <section className="ad-music-section">
        <div className="ad-music-head"><div><span className="modal-kicker">DURCHGEHENDER TON</span><h3>🎵 Hintergrundmusik</h3><p>Diese Musik läuft unabhängig von den Bildern weiter und beginnt nicht bei jedem Szenenwechsel neu.</p></div>
          <label className="ad-music-store">Musik für<select value={adPreferences.backgroundMusic?.store||adMusicStore} onChange={e=>{setAdMusicStore(e.target.value);if(adPreferences.backgroundMusic)void setBackgroundMusicSettings({store:e.target.value})}}>{adTargetStoreOptions.map(store=><option key={store} value={store}>{store==="Alle"?"Alle meine Läden":store}</option>)}</select></label>
        </div>
        {!adPreferences.backgroundMusic?<label className="ad-music-upload"><input type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/x-wav,audio/ogg" disabled={adMediaLoading} onChange={e=>{void uploadBackgroundMusic(e.target.files?.[0]);e.currentTarget.value=""}}/><span>♪</span><div><strong>Musikdatei hochladen</strong><small>MP3, M4A, AAC, WAV oder OGG · max. 50 MB</small></div></label>:<div className="ad-music-current">
          <div className="ad-music-preview">{youtubeVideoId(adPreferences.backgroundMusic.url)?<ManagedYoutubePlayer url={adPreferences.backgroundMusic.url} visible keepAudio={false} volume={adPreferences.musicVolume} soundEnabled preview/>:String(adPreferences.backgroundMusic.mime||"").startsWith("video/")?<ManagedDirectVideo url={adPreferences.backgroundMusic.url} visible keepAudio={false} volume={adPreferences.musicVolume} soundEnabled preview/>:<audio src={adPreferences.backgroundMusic.url} controls preload="metadata"/>}</div>
          <div className="ad-music-info"><strong>{adPreferences.backgroundMusic.name}</strong><small>{adPreferences.backgroundMusic.sourceMediaId?"Ton aus einem Werbevideo":"Eigene Musikdatei"}</small>
            <label className="ad-music-enabled"><input type="checkbox" checked={adPreferences.musicEnabled} onChange={e=>void setBackgroundMusicSettings({enabled:e.target.checked})}/><span>Hintergrundmusik aktiv</span></label>
            <label>Lautstärke <b>{Math.round(adPreferences.musicVolume*100)} %</b><input type="range" min="0" max="100" value={Math.round(adPreferences.musicVolume*100)} onChange={e=>setAdPreferences(current=>({...current,musicVolume:Number(e.target.value)/100}))} onPointerUp={e=>void setBackgroundMusicSettings({volume:Number(e.currentTarget.value)/100})} onKeyUp={e=>void setBackgroundMusicSettings({volume:Number((e.currentTarget as HTMLInputElement).value)/100})}/></label>
          </div>
          <button type="button" className="danger" onClick={()=>void deleteBackgroundMusic()} disabled={adMediaLoading}>Musik entfernen</button>
        </div>}
      </section>

      {adMediaError&&<p className="personal-ad-error">{adMediaError}</p>}
      <div className="ad-manager-count"><strong>{adPreferences.media.length}</strong><span>/ 30 Werbeszenen</span></div>

      {adPreferences.media.length>0?<div className="ad-manager-list advanced">{adPreferences.media.map((item,index)=>{
        const isYoutube=!!youtubeVideoId(item.url),duration=Math.max(2,Number(item.durationSeconds)||8),volume=Math.max(0,Math.min(1,Number(item.volume??.65))),playMode=item.type==="video"?(item.playMode==="full"?"full":"duration"):"duration";
        return <article key={item.id} className={item.continueAudio?"audio-continuing":""}>
          <div className="ad-manager-preview rich">{item.type==="image"?<img src={item.url} alt={item.name}/>:isYoutube?<ManagedYoutubePlayer url={item.url} visible keepAudio={false} volume={volume} soundEnabled preview/>:<ManagedDirectVideo url={item.url} visible keepAudio={false} volume={volume} soundEnabled preview/>}</div>
          <div className="ad-manager-info advanced"><div className="ad-media-title"><strong>{item.name}</strong><span>{item.type==="image"?"BILD":isYoutube?"YOUTUBE":"VIDEO"}</span></div><small>Nur @{currentAuthUser?.username||"Konto"} · {item.store==="Alle"||!item.store?"alle Läden":item.store}</small>
            <div className="ad-media-settings-grid">
              <label>Anzeige in<select value={item.store||"Alle"} onChange={e=>void saveAdMediaPatch(item.id,{store:e.target.value})}>{adTargetStoreOptions.map(store=><option key={store} value={store}>{store==="Alle"?"Alle meine Läden":store}</option>)}</select></label>
              {item.type==="image"?<label>Dauer<input type="number" min="2" max="120" value={duration} onChange={e=>patchAdMediaLocal(item.id,{durationSeconds:Number(e.target.value)})} onBlur={e=>void saveAdMediaPatch(item.id,{durationSeconds:Number(e.currentTarget.value)})}/><span>Sek.</span></label>:<label>Video wechseln<select value={playMode} onChange={e=>void saveAdMediaPatch(item.id,{playMode:e.target.value as "duration"|"full"})}><option value="full">Wenn Video fertig ist</option><option value="duration">Nach fester Zeit</option></select></label>}
              {item.type==="video"&&playMode==="duration"&&<label>Sichtbar für<input type="number" min="2" max="120" value={duration} onChange={e=>patchAdMediaLocal(item.id,{durationSeconds:Number(e.target.value)})} onBlur={e=>void saveAdMediaPatch(item.id,{durationSeconds:Number(e.currentTarget.value)})}/><span>Sek.</span></label>}
              {item.type==="video"&&<label className="ad-volume-control">Video-Lautstärke <b>{Math.round(volume*100)} %</b><input type="range" min="0" max="100" value={Math.round(volume*100)} onChange={e=>patchAdMediaLocal(item.id,{volume:Number(e.target.value)/100})} onPointerUp={e=>void saveAdMediaPatch(item.id,{volume:Number(e.currentTarget.value)/100})} onKeyUp={e=>void saveAdMediaPatch(item.id,{volume:Number((e.currentTarget as HTMLInputElement).value)/100})}/></label>}
            </div>
            {item.type==="video"&&<div className="ad-video-audio-options"><label><input type="checkbox" checked={item.continueAudio===true} onChange={e=>void saveAdMediaPatch(item.id,{continueAudio:e.target.checked,...(e.target.checked?{playMode:"duration" as const}:{})})}/><span>🔊 Ton läuft bei den nächsten Bildern weiter</span></label><button type="button" onClick={()=>void useVideoAsBackgroundAudio(item)}>♪ Diesen Ton als Hintergrundmusik</button></div>}
            {item.continueAudio&&<p className="ad-audio-note">Der Player bleibt im Hintergrund aktiv. Wenn diese Videoszene wieder erscheint, läuft derselbe Ton weiter.</p>}
          </div>
          <div className="ad-manager-actions"><button type="button" disabled={adMediaLoading||index===0} onClick={()=>void moveAdMedia(item.id,-1)}>↑</button><button type="button" disabled={adMediaLoading||index===adPreferences.media.length-1} onClick={()=>void moveAdMedia(item.id,1)}>↓</button><button type="button" className="danger" disabled={adMediaLoading} onClick={()=>void deleteAdMedia(item.id)}>Löschen</button></div>
        </article>})}</div>:<div className="personal-ad-empty">Noch keine Werbeszenen. Lade direkt ein Bild oder Video von deinem Gerät hoch.</div>}
    </section></div>}

    {showSettings&&<div className="modal-backdrop"><section className="form-modal settings-modal"><button className="modal-close" onClick={()=>setShowSettings(false)}>×</button><span className="modal-kicker">BON-DESIGN</span><h2>Laden & Logo einrichten</h2><p>Das Logo wird automatisch schwarz-weiß und mittig auf dem Bon platziert.</p><label className="settings-name">Ladenname<input value={storeDraft} onChange={e=>setStoreDraft(e.target.value)} placeholder="Mein Laden"/></label><label className="logo-upload"><input type="file" accept="image/*" onChange={e=>loadLogo(e.target.files?.[0])}/>{logoDraft?<img src={logoDraft} alt="Logo-Vorschau"/>:<><span>⬆</span><strong>Logo hochladen</strong><small>PNG oder JPG auswählen</small></>}</label>{logoDraft&&<button className="remove-logo" onClick={()=>setLogoDraft("")}>Logo entfernen – Ladenname verwenden</button>}
<div className="personal-ad-settings">
  <div className="personal-ad-settings-head"><div><span className="modal-kicker">KUNDENWERBUNG</span><h3>Werbung</h3><p>Für Videos, Bilder, Reihenfolge und Laden-Zuordnung gibt es jetzt den eigenen Werbe-Manager.</p><button type="button" className="open-ad-manager-inline" onClick={()=>{setShowSettings(false);openAdManager()}}>📺 Werbung verwalten</button></div><label className="personal-ad-toggle"><input type="checkbox" checked={adPreferences.autoProducts} onChange={e=>void setAutoProductAds(e.target.checked)}/><span>Eigene Verkaufsprodukte automatisch bewerben</span></label></div>
  <label className={`personal-ad-upload ${adMediaLoading?"loading":""}`}><input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime" disabled={adMediaLoading||adPreferences.media.length>=30} onChange={e=>{void uploadAdMedia(e.target.files);e.currentTarget.value=""}}/><span>＋</span><strong>{adMediaLoading?"Wird hochgeladen …":"Bilder oder Videos hinzufügen"}</strong><small>PNG, JPG, WebP, GIF, MP4, WebM oder MOV · max. 50 MB pro Datei</small></label>
  {adMediaError&&<p className="personal-ad-error">{adMediaError}</p>}
  {adPreferences.media.length>0?<div className="personal-ad-media-list">{adPreferences.media.map(item=><article key={item.id}>{item.type==="image"?<img src={item.url} alt={item.name}/>:youtubeVideoId(item.url)?<div className="personal-ad-youtube-chip">▶ YouTube</div>:<video src={item.url} muted playsInline/>}<div><strong>{item.name}</strong><small>{item.type==="image"?"Bild":"Video"} · nur @{currentAuthUser?.username||"Konto"}</small></div><button type="button" onClick={()=>void deleteAdMedia(item.id)} disabled={adMediaLoading}>Löschen</button></article>)}</div>:<div className="personal-ad-empty">Noch keine eigenen Werbebilder oder Videos für dieses Konto.</div>}
</div>
<button className="save-form" onClick={saveSettings}>Laden & Logo speichern</button></section></div>}

    {showHistory&&<div className="modal-backdrop history-backdrop"><section className="history-modal"><div className="history-head"><div><span className="modal-kicker">KAUFARCHIV</span><h2>Alle Käufe und Bons</h2><p>Mit Datum und Uhrzeit gespeichert. Jeder Bon kann erneut geöffnet, geändert oder gedruckt werden.</p></div><div className="history-head-actions"><button onClick={openReceiptScanner}>▦ Bon scannen</button><button onClick={()=>openPrintManager()}>▤ Bons zum Drucken auswählen</button><button onClick={()=>setShowHistory(false)}>×</button></div></div><div className="history-list">{receiptHistory.length===0?<div className="history-empty">Noch keine Käufe gespeichert.</div>:receiptHistory.map(record=><article key={record.id} className={record.kind==="return"?"return-record":""}><div className="history-type"><span>{record.kind==="return"?"↩":"✓"}</span><div><strong>{record.kind==="return"?"Rückgabe":"Verkauf"} · Bon {record.number}</strong><small>{record.date} · {record.storeType}</small></div></div><div className="history-total">{money(record.total)}</div><div className="history-actions"><button onClick={()=>{setReceipt(record);setShowHistory(false)}}>Bon ansehen</button><button className="customer-qr-history-button" disabled={customerReceiptQrLoading} onClick={()=>void openCustomerReceiptQr(record)}>▦ Kunden-QR-Code</button><button onClick={()=>openPrintManager(record.id)}>Drucken</button><button onClick={()=>setEditingReceipt(structuredClone(record))}>Verändern</button>{record.kind==="sale"&&<button className="return-button" onClick={()=>{createReturn(record);setShowHistory(false)}}>Rückgabe</button>}</div></article>)}</div></section></div>}

    {(customerReceiptQr||customerReceiptQrLoading||customerReceiptQrError)&&<div className="modal-backdrop customer-receipt-qr-backdrop"><section className="customer-receipt-qr-modal">
      <button className="modal-close" onClick={closeCustomerReceiptQr}>×</button>
      <span className="modal-kicker">DIGITALER KUNDENBON</span>
      <h2>{customerReceiptQr?`Bon ${customerReceiptQr.receipt.number}`:"Kunden-QR-Code"}</h2>
      {customerReceiptQrLoading?<div className="customer-qr-loading">QR-Code wird erstellt …</div>:customerReceiptQrError?<div className="customer-qr-error">{customerReceiptQrError}</div>:customerReceiptQr&&<>
        <p>Der Kunde scannt diesen QR-Code mit seiner Handykamera und sieht genau diesen Kassenbon – ohne Anmeldung.</p>
        <div className="customer-qr-main"><CustomerReceiptQr value={customerReceiptQr.url}/></div>
        <div className="customer-qr-bon-info"><span>{customerReceiptQr.receipt.date}</span><strong>{money(customerReceiptQr.receipt.total)}</strong><small>{customerReceiptQr.receipt.payment}</small></div>
        <div className="customer-qr-actions"><button type="button" onClick={()=>void navigator.clipboard?.writeText(customerReceiptQr.url)}>Link kopieren</button><a href={customerReceiptQr.url} target="_blank" rel="noreferrer">Digitalen Bon öffnen</a></div>
        <small className="customer-qr-security">Der Link ist zufällig und öffnet ausschließlich diesen einen Bon.</small>
      </>}
    </section></div>}

    {showPrintManager&&<div className="modal-backdrop print-manager-backdrop"><section className="print-manager-modal"><button className="modal-close" onClick={()=>setShowPrintManager(false)}>×</button><span className="modal-kicker">A4 DRUCKAUSWAHL</span><h2>Welche Bons möchtest du drucken?</h2><p>Wähle einen Bon oder zwei unterschiedliche Bons. Es wird nichts doppelt gedruckt.</p><div className="print-choice-count"><strong>{printSelection.length}</strong><span>von maximal 2 Bons ausgewählt</span></div><div className="print-choice-list">{receiptHistory.length===0?<p>Noch keine Bons vorhanden.</p>:receiptHistory.map(record=><label key={record.id} className={printSelection.includes(record.id)?"selected":""}><input type="checkbox" checked={printSelection.includes(record.id)} onChange={()=>togglePrintReceipt(record.id)}/><span>{record.kind==="return"?"↩":"▤"}</span><div><strong>Bon {record.number}</strong><small>{record.date} · {record.kind==="return"?"Rückgabe":"Verkauf"}</small></div><b>{money(record.total)}</b></label>)}</div><div className="print-manager-actions"><button className="secondary" onClick={()=>setShowPrintManager(false)}>Abbrechen</button><button className="primary" disabled={!printReceipts.length} onClick={()=>window.print()}>{printReceipts.length===1?"1 Bon drucken":"2 verschiedene Bons auf A4 drucken"}</button></div></section></div>}

    {editingReceipt&&<div className="modal-backdrop edit-receipt-backdrop"><section className="edit-receipt-modal"><button className="modal-close" onClick={()=>setEditingReceipt(null)}>×</button><span className="modal-kicker">BON BEARBEITEN</span><h2>Bon {editingReceipt.number} verändern</h2><p>Artikelname, Menge, Preis und Notiz können geändert werden. Die Summe wird neu berechnet.</p><div className="edit-lines">{editingReceipt.items.map((item,index)=><div key={`${item.id}-${index}`}><input aria-label="Artikelname" value={item.name} onChange={e=>setEditingReceipt({...editingReceipt,items:editingReceipt.items.map((line,i)=>i===index?{...line,name:e.target.value}:line)})}/><input aria-label="Menge" type="number" value={item.quantity} onChange={e=>setEditingReceipt({...editingReceipt,items:editingReceipt.items.map((line,i)=>i===index?{...line,quantity:Number(e.target.value)}:line)})}/><label><input aria-label="Preis" inputMode="decimal" value={String(item.price)} onChange={e=>setEditingReceipt({...editingReceipt,items:editingReceipt.items.map((line,i)=>i===index?{...line,price:Number(e.target.value.replace(",","."))||0}:line)})}/><span>€</span></label></div>)}</div><label className="receipt-note-edit">Notiz<textarea value={editingReceipt.note||""} onChange={e=>setEditingReceipt({...editingReceipt,note:e.target.value})} placeholder="Optionale Notiz zum Bon"/></label><div className="edit-receipt-total"><span>Neue Summe</span><strong>{money(editingReceipt.items.reduce((sum,item)=>sum+item.price*item.quantity,0))}</strong></div><button className="save-form" onClick={saveEditedReceipt}>Änderungen speichern</button></section></div>}

    {receipt&&<div className="modal-backdrop receipt-backdrop"><section className="receipt-preview-modal"><div className="receipt-preview-head"><div><span>{receipt.kind==="return"?"↩ RÜCKGABE GESPEICHERT":"✓ BON DIGITAL GEÖFFNET"}</span><h2>{receipt.kind==="return"?"Rückgabebon":"Bon kontrollieren"}</h2><p>Barcode und QR-Code können später gescannt werden, um genau diesen Bon wieder zu öffnen.</p></div><button onClick={()=>setReceipt(null)}>×</button></div><div className="receipt-stage"><ReceiptPaper receipt={receipt} settings={settings} rule={getStoreRule(receipt.storeType)}/></div><div className="receipt-actions"><button className="secondary" onClick={()=>setReceipt(null)}>Schließen</button><button className="secondary" onClick={()=>setEditingReceipt(structuredClone(receipt))}>✎ Verändern</button>{receipt.kind==="sale"&&<button className="secondary return-action" onClick={()=>createReturn(receipt)}>↩ Rückgabe</button>}<button className="secondary" onClick={saveReceipt}>⇩ Speichern</button><button className="primary" onClick={()=>openPrintManager(receipt.id)}>▤ Druckauswahl öffnen</button></div></section></div>}
    {printReceipts.length>0&&<div className={`print-sheet count-${printReceipts.length}`}>{printReceipts.map(record=><ReceiptPaper key={record.id} receipt={record} settings={settings} rule={getStoreRule(record.storeType)} className="print-receipt"/>)}</div>}
  </main>
}
