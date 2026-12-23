import http from 'http';import crypto from 'crypto';
const K='tajny-klucz-do-testow-lokalnych-1234567890',U=new Map(),b=x=>Buffer.from(typeof x==='string'?x:JSON.stringify(x)).toString('base64url');
const jwt=c=>{const h=b({alg:'HS256',typ:'JWT'})+'.'+b(c);return h+'.'+crypto.createHmac('sha256',K).update(h).digest('base64url')};
export const anon=jwt({role:'anon',exp:4e9});
const ses=u=>{const exp=Math.floor(Date.now()/1000)+3600;return{access_token:jwt({sub:u.id,email:u.email,role:'authenticated',exp}),token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r_'+u.id,user:{id:u.id,email:u.email,aud:'authenticated',role:'authenticated'}}};
http.createServer((q,r)=>{let d=[];q.on('data',c=>d.push(c));q.on('end',()=>{const B=Buffer.concat(d),C={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'};if(q.method==='OPTIONS'){r.writeHead(204,C);return r.end()}
 const u=new URL(q.url,'http://x'),J=(s,o)=>{r.writeHead(s,{...C,'content-type':'application/json'});r.end(JSON.stringify(o))};
 if(u.pathname==='/anon')return J(200,{anon});
 if(u.pathname.startsWith('/auth/v1/')){let o={};try{o=JSON.parse(B.toString()||'{}')}catch(_){}const p=u.pathname.slice(9);
  if(p==='signup'){if([...U.values()].some(x=>x.email===o.email))return J(422,{code:'user_already_exists',msg:'User already registered'});const x={id:crypto.randomUUID(),email:o.email,password:o.password};U.set(x.id,x);return J(200,ses(x))}
  if(p==='token'){const x=u.searchParams.get('grant_type')==='password'?[...U.values()].find(x=>x.email===o.email&&x.password===o.password):U.get(String(o.refresh_token||'').slice(2));return x?J(200,ses(x)):J(400,{code:'invalid_credentials',msg:'Invalid login credentials'})}
  if(p==='user'){const t=(q.headers.authorization||'').split('.')[1];const c=t?JSON.parse(Buffer.from(t,'base64url')):{};const x=U.get(c.sub);return x?J(200,{id:x.id,email:x.email}):J(401,{msg:'no'})}
  return J(200,{})}
 const h={...q.headers};delete h.host;if(!h.authorization&&h.apikey)h.authorization='Bearer '+h.apikey;const p=http.request({port:3001,path:q.url.replace('/rest/v1',''),method:q.method,headers:h},z=>{const hh={...z.headers,...C};r.writeHead(z.statusCode,hh);z.pipe(r)});p.on('error',e=>J(502,{message:String(e)}));p.end(B)})}).listen(3002);
