import crypto from 'node:crypto';
import {auth,db,reply,failure,requireConfig} from '../../lib/neon-server';
export const runtime='nodejs';export const dynamic='force-dynamic';
const clamp=(v:unknown,n=160)=>String(v??'').trim().slice(0,n);
const num=(v:unknown)=>Number.isFinite(Number(v))?Number(v):0;
function clean(raw:any){return {id:clamp(raw?.id,120),number:clamp(raw?.number,80),barcode:clamp(raw?.barcode,120),kind:raw?.kind==='return'?'return':'sale',storeType:clamp(raw?.storeType,80),date:clamp(raw?.date,120),createdAt:num(raw?.createdAt),items:Array.isArray(raw?.items)?raw.items.slice(0,120).map((i:any)=>({id:num(i?.id),name:clamp(i?.name,120)||'Artikel',price:num(i?.price),quantity:num(i?.quantity)||1,unit:clamp(i?.unit,50),category:clamp(i?.category,80),barcode:clamp(i?.barcode,80)})):[],total:num(raw?.total),tax:num(raw?.tax),payment:clamp(raw?.payment,40),given:raw?.given==null?null:num(raw.given),change:raw?.change==null?null:num(raw.change),note:clamp(raw?.note,400),originalNumber:clamp(raw?.originalNumber,80)}};
export async function POST(req:Request){try{
 requireConfig();const b=await req.json();
 if(b.action==='get'){
  const t=clamp(b.token,128);if(!/^[a-f0-9]{64}$/.test(t))return reply(404,{ok:false,error:'Bon nicht gefunden.'});
  const r=(await db.query('select store_name,payload,updated_at from public.ks_v16_receipt_shares where share_token=$1 and revoked_at is null',[t])).rows[0];if(!r)return reply(404,{ok:false,error:'Dieser digitale Bon ist nicht mehr verfügbar.'});return reply(200,{ok:true,storeName:r.store_name,receipt:r.payload,updatedAt:Number(r.updated_at)});
 }
 const me=await auth(req);if(!me)return reply(401,{ok:false,error:'Bitte neu anmelden.'});
 const now=Date.now();
 if(b.action==='create_share'){
  const receipt=clean(b.receipt);if(!receipt.id||!receipt.number||!receipt.items.length)return reply(400,{ok:false,error:'Bon ist unvollständig.'});
  const name=clamp(b.storeName,120)||receipt.storeType||'Kassenspiel';const token=crypto.randomBytes(32).toString('hex');
  const r=await db.query(`insert into public.ks_v16_receipt_shares(share_token,receipt_id,receipt_number,company_id,created_by,store_name,payload,created_at,updated_at,revoked_at) values($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$8,null) on conflict ((coalesce(company_id,'__system__'::text)),receipt_id) do update set receipt_number=excluded.receipt_number,store_name=excluded.store_name,payload=excluded.payload,updated_at=excluded.updated_at,revoked_at=null where ks_v16_receipt_shares.created_by=excluded.created_by or $9::boolean returning share_token`,[token,receipt.id,receipt.number,me.company_id,me.id,name,JSON.stringify(receipt),now,me.role!=='employee']);
  if(!r.rowCount)return reply(403,{ok:false,error:'Keine Berechtigung für diesen Bon.'});return reply(200,{ok:true,token:r.rows[0].share_token,created:r.rows[0].share_token===token});
 }
 if(b.action==='revoke_share'){
  const id=clamp(b.receiptId,120);if(!id)return reply(400,{ok:false,error:'Bon fehlt.'});await db.query('update public.ks_v16_receipt_shares set revoked_at=$1,updated_at=$1 where receipt_id=$2 and company_id is not distinct from $3 and (created_by=$4 or $5::boolean)',[now,id,me.company_id,me.id,me.role!=='employee']);return reply(200,{ok:true});
 }
 return reply(400,{ok:false,error:'Unbekannte Aktion.'});
}catch(e){return failure(e)}}
