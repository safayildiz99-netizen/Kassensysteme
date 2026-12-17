import crypto from 'node:crypto';
import {Pool} from 'pg';
export const db=new Pool({connectionString:process.env.DATABASE_URL,max:3,connectionTimeoutMillis:10000,idleTimeoutMillis:10000,statement_timeout:15000});
export const reply=(status:number,data:unknown)=>Response.json(data,{status,headers:{'cache-control':'no-store'}});
export type User={id:string;company_id:string|null;role:'superadmin'|'company_admin'|'employee';active:boolean};
export function requireConfig(){if(!process.env.DATABASE_URL||(process.env.APP_SECRET||'').length<32)throw Error('Server configuration missing');}
export async function auth(req:Request):Promise<User|null>{
 requireConfig();
 let uid:string;
 try{const [body,sig,extra]=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'').split('.');if(!body||!sig||extra)return null;const expected=crypto.createHmac('sha256',process.env.APP_SECRET!).update(body).digest('base64url');const a=Buffer.from(sig),b=Buffer.from(expected);if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return null;const p=JSON.parse(Buffer.from(body,'base64url').toString('utf8'));if(typeof p.uid!=='string'||typeof p.exp!=='number'||p.exp<=Date.now())return null;uid=p.uid;}catch{return null;}
 const r=await db.query<User>('select id,company_id,role,active from public.ks_v16_users where id=$1 and active=true',[uid]);return r.rows[0]||null;
}
export const failure=(e:unknown)=>{console.error('KassenSpiel API failure',e&&typeof e==='object'&&'code' in e?String(e.code):'unknown');return reply(500,{ok:false,error:'Serververbindung fehlgeschlagen.'})};
