/* imitacja supabase-js w pamięci: docs, members, rpc cook_/supplier_/avail_ */
(()=>{
 const DB=window.__DB||(window.__DB={docs:new Map(),members:[],invites:[],role:'owner',email:'test@x.pl',uid:'u1',log:[],offline:false,fail:null,avail:{}});
 const L=[];window.__rt=L;/* DB.R2 = {id:{ścieżka:dane}}: dokumenty innych restauracji tego samego konta */
 const UT=DB.ut||(DB.ut=new Map()),tick=p=>UT.set(p,new Date(1.8e12+(DB.un=(DB.un||0)+1)*1000).toISOString());
 const net=()=>{if(DB.offline)return{data:null,error:{message:'Failed to fetch'}};return null};
 const emit=(type,path,data)=>{setTimeout(()=>L.forEach(f=>f({eventType:type,new:{path,data,restaurant_id:'r1'},old:{path,restaurant_id:'r1'}})),5)};
 window.__emit=(path,data)=>{tick(path);if(data)DB.docs.set(path,JSON.parse(JSON.stringify(data)));else DB.docs.delete(path);emit(data?'UPDATE':'DELETE',path,data)};
 const like=(s,p)=>new RegExp('^'+p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/%/g,'.*')+'$').test(s);
 function Q(t){const f=[];let op='select',payload=null,ord=null,rg=null,single=false;const q={
  select(){return q},eq(k,v){f.push(r=>r[k]===v);return q},in(k,v){const S=new Set(v);f.push(r=>S.has(r[k]));return q},like(k,p){f.push(r=>like(r[k],p));return q},not(k,o,p){f.push(r=>!like(r[k],p));return q},order(k,o){ord=[k,o&&o.ascending===false];return q},range(a,b){rg=[a,b];return q},maybeSingle(){single=true;return q},
  upsert(p){op='upsert';payload=p;return q},update(p){op='update';payload=p;return q},delete(){op='delete';return q},
  then(a,b){return run().then(a,b)}};
  async function run(){await new Promise(r=>setTimeout(r,DB.delay||0));const n=net();if(n)return n;
   if(t==='docs'){if(DB.role==='cook'||DB.role==='supplier')return{data:op==='select'?[]:null,error:op==='select'?null:{code:'42501',message:'row-level security'}};
    if(op==='upsert'){const A=[].concat(payload);if(DB.role==='viewer'||(DB.fail&&A.some(x=>DB.fail(x.path))))return{error:{code:'42501',message:'row-level security'}};for(const x of A){if(x.restaurant_id&&x.restaurant_id!=='r1'){DB.log.push(['set2',x.restaurant_id,x.path]);continue}DB.docs.set(x.path,JSON.parse(JSON.stringify(x.data)));x.updated_at?UT.set(x.path,x.updated_at):tick(x.path);DB.log.push(['set',x.path])}for(const x of A)emit('UPDATE',x.path,x.data);return{error:null}}
    let R=[...DB.docs].map(([path,data])=>({path,data,restaurant_id:'r1',updated_at:UT.get(path)||'2026-01-01T00:00:00Z'}));for(const[rid,o]of Object.entries(DB.R2||{}))for(const[path,data]of Object.entries(o))R.push({path,data,restaurant_id:rid,updated_at:'2026-01-01T00:00:00Z'});for(const g of f)R=R.filter(g);
    if(op==='delete'){for(const r of R){DB.docs.delete(r.path);DB.log.push(['del',r.path]);emit('DELETE',r.path)}return{error:null}}
    if(ord)R.sort((a,b)=>(a[ord[0]]<b[ord[0]]?-1:1)*(ord[1]?-1:1));if(rg)R=R.slice(rg[0],rg[1]+1);DB.log.push(['sel',R.length]);R=JSON.parse(JSON.stringify(R));return{data:single?(R[0]||null):R,error:null}}
   if(t==='members'){if(op==='select')return{data:[...DB.noMem?[]:[{user_id:DB.uid,email:DB.email,role:DB.role,sup:DB.sup||null,restaurants:{id:'r1',name:DB.name||'Via Vittoria'},restaurant_id:'r1'}],...DB.members].filter(r=>f.every(g=>g(r))),error:null};return{error:null}}
   if(t==='invites'){const R=DB.invites.filter(r=>f.every(g=>g({restaurant_id:'r1',...r})));if(op==='delete'){DB.invites=DB.invites.filter(r=>!R.includes(r));return{error:null}}return{data:R,error:null}}return{data:[],error:null}}
  return q}
 const cookSee=p=>/^(recipes|inv|waste|prod|ord)\//.test(p)||p==='meta/abc'||p==='meta/settings'||p==='meta/ckv';
 const rpc=async(fn,a)=>{await new Promise(r=>setTimeout(r,DB.delay||0));const n=net();if(n)return n;DB.log.push(['rpc',fn,a&&a.p_path]);
  if(fn==='cook_pull'){const o=[];for(const[p,d]of DB.docs){if(p.startsWith('products/')){const{price,h,date,...x}=d;o.push({path:p,data:{...x,price:0,h:[]}})}else if(/^maps\//.test(p)||/^items\//.test(p)||cookSee(p))o.push({path:p,data:d})}if(!DB.docs.has('meta/ckv'))o.push({path:'meta/ckv',data:{v:2}});return{data:o,error:null}}
  if(fn==='cook_save'){if(a.p_data)DB.docs.set(a.p_path,a.p_data);else DB.docs.delete(a.p_path);return{error:null}}
  if(fn==='supplier_pull'){const o=[];for(const[p,d]of DB.docs){if((p.startsWith('products/')||p.startsWith('invo/')||p.startsWith('nego/')||p.startsWith('tick/'))&&d.sup===DB.sup)o.push({path:p,data:d})}o.push({path:'meta/sup',data:{sup:DB.sup}});return{data:o,error:null}}
  if(fn==='supplier_save'){DB.docs.set(a.p_path,a.p_data);return{error:null}}
  if(fn==='grafik_pull'){if(DB.noZ)return{data:null,error:{message:'Could not find the function public.grafik_pull',code:'PGRST202'}};const e=DB.docs.get('graf/ekipa')||{};return{data:e.p||[],error:null}}
  if(fn==='avail_pull'){const e=DB.docs.get('graf/ekipa')||{};return{data:{p:(e.p||[]).map(x=>DB.stripZ?{id:x.id,n:x.n}:x),closed:e.closed||[],dl:e.dl||25,taken:[],me:DB.avail[DB.uid]||{d:{},h:{},ok:{}}},error:null}}
  if(fn==='join_restaurant'){const i=DB.invites.find(x=>x.code===a.p_code);if(!i)return{data:null,error:{message:'invalid code'}};DB.invites=DB.invites.filter(x=>x!==i);DB.noMem=false;DB.role=i.role;return{data:'r1',error:null}}
  if(fn==='new_invite'){if(DB.role!=='owner')return{data:null,error:{message:'forbidden'}};const code=('abc'+(DB.invites.length+1)).padEnd(12,'0');DB.invites.push({code,role:a.p_role,restaurant_id:'r1',created_at:new Date().toISOString()});return{data:code,error:null}}
  if(fn==='avail_save'){DB.avail[DB.uid]={...a.p_data,t:new Date().toISOString()};DB.docs.set('avail/'+DB.uid,DB.avail[DB.uid]);return{data:DB.avail[DB.uid],error:null}}
  if(window.__rpc&&window.__rpc[fn])return window.__rpc[fn](a,DB);
  return{data:null,error:{code:'PGRST202',message:'Could not find the function public.'+fn}}};
 const ses=()=>DB.noSes?null:{user:{id:DB.uid,email:DB.email}},login=async({email})=>{if(/@zle/.test(email))return{data:{},error:{message:'Invalid login credentials'}};DB.noSes=false;DB.email=email;return{data:{session:ses()},error:null}};
 window.supabase={createClient(){return{from:Q,rpc,auth:{signInWithPassword:login,signUp:login,getSession:async()=>({data:{session:ses()}}),signOut:async()=>({}),onAuthStateChange(){},refreshSession:async()=>({})},channel(){const c={on(_a,_b,f){L.push(f);return c},subscribe(cb){setTimeout(()=>cb('SUBSCRIBED'),5);return c}};return c}}}};
})();
