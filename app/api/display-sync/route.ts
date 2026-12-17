import {auth,db,reply,failure} from '../../lib/neon-server';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function POST(req:Request){try{
 const me=await auth(req);if(!me)return reply(401,{ok:false,error:'Bitte neu anmelden.'});
 const input=await req.json();const scope=me.company_id?'company_id':'user_id',id=me.company_id||me.id;
 if(input.action==='get'){
  const meta=(await db.query(`select updated_at,user_id from public.ks_v16_customer_display_state where ${scope}=$1 order by updated_at desc limit 1`,[id])).rows[0];
  if(!meta)return reply(200,{ok:true,payload:null,updatedAt:0,sourceUserId:null});
  if(Number(input.since)===Number(meta.updated_at)&&input.sourceUserId===meta.user_id)return reply(200,{ok:true,unchanged:true,updatedAt:Number(meta.updated_at),sourceUserId:meta.user_id});
  const row=(await db.query(`select payload,updated_at,user_id from public.ks_v16_customer_display_state where ${scope}=$1 order by updated_at desc limit 1`,[id])).rows[0];
  return reply(200,{ok:true,payload:row?.payload??null,updatedAt:Number(row?.updated_at)||0,sourceUserId:row?.user_id??null});
 }
 if(input.action==='set'){
  if(!input.payload||typeof input.payload!=='object')return reply(400,{ok:false,error:'Anzeigedaten fehlen.'});
  const p=JSON.stringify(input.payload);if(Buffer.byteLength(p)>150000)return reply(413,{ok:false,error:'Anzeigedaten sind zu groß.'});
  const now=Date.now();await db.query('insert into public.ks_v16_customer_display_state(user_id,company_id,payload,updated_at) values ($1,$2,$3::jsonb,$4) on conflict(user_id) do update set company_id=excluded.company_id,payload=excluded.payload,updated_at=excluded.updated_at',[me.id,me.company_id,p,now]);return reply(200,{ok:true,updatedAt:now});
 }
 if(input.action==='clear'){await db.query('delete from public.ks_v16_customer_display_state where user_id=$1',[me.id]);return reply(200,{ok:true});}
 return reply(400,{ok:false,error:'Unbekannte Aktion.'});
}catch(e){return failure(e)}}
