// Local unit smoke tests. Mock database only, no real credentials or writes.
const assert=require('node:assert/strict'), crypto=require('node:crypto'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'),ts=require('typescript');
process.env.DATABASE_URL='postgresql://test.invalid/db';process.env.APP_SECRET='test-only-not-a-real-secret-0123456789';
const queries=[];let handler=async(sql,params)=>{throw Error('Unexpected query: '+sql)};
class Pool{query(sql,params=[]){queries.push([sql,params]);return handler(sql,params)}}
const loaded=new Map();
function load(file){file=path.resolve(file);if(loaded.has(file))return loaded.get(file);const module={exports:{}};loaded.set(file,module.exports);const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;const req=name=>name==='pg'?{Pool}:name.startsWith('.')?load(path.resolve(path.dirname(file),name+'.ts')):require(name);vm.runInThisContext('(function(require,module,exports){'+js+'\n})',{filename:file})(req,module,module.exports);return module.exports;}
const display=load('app/api/display-sync/route.ts'), receipt=load('app/api/public-receipt/route.ts'), company=load('app/api/company-admin/route.ts');
function token(){const b=Buffer.from(JSON.stringify({uid:'test-user',exp:Date.now()+10000})).toString('base64url');return b+'.'+crypto.createHmac('sha256',process.env.APP_SECRET).update(b).digest('base64url')}
function req(body,auth){return new Request('http://localhost/api',{method:'POST',headers:{'content-type':'application/json',...(auth?{authorization:'Bearer '+auth}:{})},body:JSON.stringify(body)})}
(async()=>{for(const r of [display,company])assert.equal((await r.POST(req({action:'get'}))).status,401);assert.equal(queries.length,0);assert.equal((await receipt.POST(req({action:'get',token:'bad'}))).status,404);assert.equal(queries.length,0);
handler=async(sql,params)=>{if(sql.includes('ks_v16_users'))return{rows:[{id:'test-user',company_id:'test-company',role:'employee',active:true}]};if(sql.startsWith('select updated_at,user_id')){assert.deepEqual(params,['test-company']);return{rows:[{updated_at:123,user_id:'test-user'}]}}throw Error('Unexpected query')};
const result=await display.POST(req({action:'get',since:123,sourceUserId:'test-user'},token()));assert.equal(result.status,200);assert.equal((await result.json()).unchanged,true);assert.equal((await company.POST(req({action:'update_store_rules',storeRules:{}},token()))).status,403);
assert.equal((await receipt.POST(req({action:'create_share',receipt:{}},token()))).status,400);
console.log('PASS: 6 authorization, validation and unchanged-state checks. Mock database only.');})().catch(e=>{console.error(e);process.exit(1)});
