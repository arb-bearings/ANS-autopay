// Local simulation only: never uploads or writes to the database.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
require('tsconfig-paths').register({baseUrl:process.cwd(),paths:{'@/*':['./*']}});
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
require.extensions['.ts']=(m,f)=>m._compile(compile(fs.readFileSync(f,'utf8')),f);
const excel=require('../lib/excel.ts'),XLSX=require('xlsx');
const filename=fs.readdirSync('.').find(f=>f.startsWith('UPDATED DEALER'));
const buffer=fs.readFileSync(filename), rows=excel.parseWorkbook(buffer,'master');
const raw=XLSX.utils.sheet_to_json(XLSX.read(buffer).Sheets[XLSX.read(buffer).SheetNames[0]],{header:1,defval:''});
const newContacts=excel.mapMasterRows(rows,'company:arb-bearings-private-limited');
const storagePath=path.resolve('lib/storage.ts'),m=new Module(storagePath,module);m.filename=storagePath;m.paths=module.paths;
m._compile(compile(fs.readFileSync(storagePath,'utf8')+'\nexport { normalizeDatabase };'),storagePath);
let database=m.exports.normalizeDatabase(require('../tmp/routing-audit/snapshot.json').ARB.state);
const oldLoad=Module._load;
Module._load=function(request,parent,isMain){
 if(request==='@/lib/storage')return {readDatabase:async()=>database,updateDatabase:async fn=>{await fn(database);database=m.exports.normalizeDatabase(database);}};
 if(request==='@/lib/excel')return {...excel,readStoredWorkbookRows:async()=>({rows}),writeStoredWorkbookRows:async()=>{throw Error('Unexpected workbook write');}};
 if(request==='@/lib/mongodb')throw Error('Database access prohibited in simulation');
 return oldLoad.call(this,request,parent,isMain);
};
const norm=v=>String(v||'').trim().toLowerCase(),uniq=a=>[...new Set(a)],group=(a,key)=>{const m=new Map();for(const r of a){const k=key(r);m.set(k,[...(m.get(k)||[]),r]);}return [...m];};
(async()=>{
 await require('../lib/workbook-sync.ts').syncStoredMasterWorkbook('company:arb-bearings-private-limited','ARB Bearings Private Limited');
 const duplicateCodes=group(newContacts,c=>norm(c.dealerCode)).filter(([k,a])=>a.length>1).map(([code,a])=>({code,rows:a.length,names:uniq(a.map(c=>c.companyName)),managers:uniq(a.map(c=>c.salespersonId+' '+c.salespersonName)),emails:uniq(a.map(c=>c.email))}));
 const managerConflicts=group(newContacts,c=>norm(c.salespersonId)).filter(([k,a])=>uniq(a.map(c=>norm(c.salespersonName)+'|'+norm(c.salespersonEmail))).length>1).map(([code,a])=>({code,identities:uniq(a.map(c=>c.salespersonName+' '+c.salespersonEmail))}));
 const mismatches=database.masterContacts.filter(c=>c.ownerId==='company:arb-bearings-private-limited').flatMap(c=>{const sp=database.salespersons.find(s=>s.id===c.salespersonId);return norm(c.salespersonName)!==norm(c.raw['manager name'])||norm(c.salespersonEmail)!==norm(c.raw['manger mail id'])||norm(sp?.employeeId)!==norm(c.raw['manager code'])?[{code:c.dealerCode,name:c.companyName,expected:c.raw['manager code']+' '+c.raw['manager name'],actual:(sp?.employeeId||c.salespersonId)+' '+c.salespersonName}]:[];});
 const overlaps=group(database.salespersons.flatMap(s=>uniq(s.dealerCodes).map(code=>({code:norm(code),manager:s.employeeId+' '+s.name}))),r=>r.code).filter(([k,a])=>a.length>1).map(([code,a])=>({code,managers:a.map(r=>r.manager)}));
 const focus=raw.map((r,i)=>({row:i+1,code:r[1],name:r[2],managerCode:r[8],manager:r[9],email:r[10],area:r[13]})).filter(r=>['D23439','D26948','D26962','D26978','D26958','D26987','D26941','D26938'].includes(r.code)||/nilakar/i.test(r.manager));
 const result={filename,rows:rows.length,importedContacts:newContacts.length,duplicateCodes,managerConflicts,mismatches,overlaps,focus,managerProfiles:database.salespersons.filter(s=>/nilak|bhasin/i.test(s.name)).map(s=>({code:s.employeeId,name:s.name,email:s.email,dealers:s.dealerCodes.length})),phoneHeaders:raw[0].slice(5,7),phonePopulated:newContacts.filter(c=>c.whatsapp).length};
 fs.writeFileSync('tmp/routing-audit/updated-sheet-check.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1;});
