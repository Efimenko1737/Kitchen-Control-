/* ---------- jedna tabela dla kilku grafików tego samego rodzaju (obie kuchnie albo obie sale), w układzie arkusza szefa:
   ludzie w kolumnach, dni w wierszach, kolor = lokal, szary = rano, czerwone 0 = wolne, X = nie może, na dole ILOŚĆ ---------- */
const RJ={k:['#4ea72e','#92d050','#5b9bd5','#f4b183','#c59bd6'],rano:'#d0d0d0',wolne:'#ff0000',wk:'#ffff00',sum:'#ffc000',d:['PON','WTO','SRO','CZW','PIA','SOB','NIE']};
const razL=(l,m)=>{const a=locN().filter(k=>(L(k).kind||'')===(L(l).kind||'')&&any(k,m));return a.length>1?a:[]};
const razM=m=>{const n=MN[m.slice(5)-1];return n[0].toUpperCase()+n.slice(1)+' '+m.slice(0,4)};
const razN=(m,A)=>('Grafik '+(L(A[0]).kind==='sala'?'sala':'kuchnia')+' razem '+razM(m)).replace(/[^\p{L}\d ._-]/gu,'');
function razT(m,A){const D=span(m),B=[...A].reverse(),C=[],has=p=>D.some(d=>A.some(k=>sh(d,k)[p]));
  /* najpierw stali ludzie każdego lokalu, na końcu ci, którzy tylko pomagają i mają zmiany */
  for(const own of[1,0])for(const k of B)for(const p of cols(k,m)){if(C.includes(p))continue;const t=L(k).team[p];if(own?t&&!t.use&&(has(p)||D.some(d=>active(p,d))):has(p))C.push(p)}
  const rows=D.map(d=>({d,n:+d.slice(8),w:RJ.d[dow(d)],in:ym(d)===m,f:A.every(k=>day(d,k).c)?RJ.wolne:isWk(d)?RJ.wk:'',c:C.map(p=>{const s=A.flatMap((k,i)=>{const x=sh(d,k)[p];return x?[{x,i}]:[]});if(!s.length){const f=off(d,p);return active(p,d)?{t:f&&f!=='A'?'X':'0',f:RJ.wolne}:{t:'',f:''}}
    return{t:s.map(y=>fh(y.x.h)+(y.x.q?'?':'')).join('/'),f:s[0].x.h<10?RJ.rano:RJ.k[s[0].i%RJ.k.length],on:s.length}})}));
  const rano=rows.some(r=>r.c.some(x=>x.on&&x.f===RJ.rano));
  return{C,rows,sum:C.map((_,j)=>rows.reduce((a,r)=>a+(r.in?r.c[j].on||0:0),0)),leg:[...B.map(k=>({t:L(k).n,f:RJ.k[A.indexOf(k)%RJ.k.length]})),...(rano?[{t:A.some(k=>L(k).ty.some(t=>/śniad/i.test(t.n)))?'śniadania':'rano, przed 10:00',f:RJ.rano}]:[]),{t:'0: wolne',f:RJ.wolne},{t:'X: nie może',f:RJ.wolne}]}}
async function razP(m,A){const T=razT(m,A),cw=92,lw=116,rh=32,top=104,k=2,w=Math.max(720,lw+T.C.length*cw+32),h=top+(T.rows.length+1)*rh+64,c=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d'),F=(s,b=600)=>g.font=b+' '+s+'px system-ui,Arial,sans-serif',K='#1d1216',box=(x,y,a,b,f)=>{g.fillStyle=f;g.fillRect(x,y,a,b)},R=16+lw+T.C.length*cw;g.scale(k,k);box(0,0,w,h,'#fff');
  box(0,0,w,60,'#14243d');g.fillStyle='#fff';g.textBaseline='middle';F(30);g.fillText(razM(m),16,31);F(20,500);g.textAlign='right';g.fillText([...A].reverse().map(x=>L(x).n).join(' i '),w-16,31,w-260);
  g.textAlign='center';F(20);g.fillStyle=K;T.C.forEach((p,i)=>g.fillText(nm(p),16+lw+i*cw+cw/2,83,cw-6));
  T.rows.forEach((r,j)=>{const y=top+j*rh;if(r.f)box(16,y,lw,rh,r.f);g.fillStyle=K;F(19,r.f?700:500);g.textAlign='right';g.fillText(r.n,16+34,y+rh/2+1);g.textAlign='left';g.fillText(r.w,16+48,y+rh/2+1);g.textAlign='center';r.c.forEach((x,i)=>{const X=16+lw+i*cw;if(x.f)box(X,y,cw,rh,x.f);if(x.t){g.fillStyle=K;F(x.on?21:16,x.on?600:400);g.fillText(x.t,X+cw/2,y+rh/2+1,cw-6)}})});
  {const y=top+T.rows.length*rh;box(16,y,R-16,rh,RJ.sum);g.fillStyle=K;F(19,700);g.fillText('ILOŚĆ',16+lw/2,y+rh/2+1);T.sum.forEach((n,i)=>g.fillText(n,16+lw+i*cw+cw/2,y+rh/2+1))}
  g.strokeStyle='#00000026';g.lineWidth=1;for(let j=0;j<=T.rows.length+1;j++){g.beginPath();g.moveTo(16,top+j*rh+.5);g.lineTo(R,top+j*rh+.5);g.stroke()}for(let i=0;i<=T.C.length;i++){const x=16+lw+i*cw+.5;g.beginPath();g.moveTo(x,top);g.lineTo(x,top+(T.rows.length+1)*rh);g.stroke()}
  let x=16;const y=h-28;g.textAlign='left';F(18,500);for(const t of T.leg){box(x,y-9,18,18,t.f);g.fillStyle=K;g.fillText(t.t,x+25,y+1);x+=44+g.measureText(t.t).width}return c}
async function razX(m,A){if(!window.ExcelJS)await lib('exceljs-4.4.0.min.js');const T=razT(m,A),wb=new window.ExcelJS.Workbook,ws=wb.addWorksheet(razM(m),{views:[{state:'frozen',xSplit:2,ySplit:1}],pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:1,margins:{left:.3,right:.3,top:.3,bottom:.3,header:.1,footer:.1}}}),n=T.C.length+2,fl=c=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+c.slice(1).toUpperCase()}}),bo={style:'thin',color:{argb:'FFBFBFBF'}},fo=b=>({name:'Times New Roman',size:11,bold:!!b,color:{argb:'FF000000'}});
  ws.columns=[{width:5},{width:7},...T.C.map(p=>({width:Math.max(10,nm(p).length+3)}))];ws.addRow(['','',...T.C.map(nm)]);
  for(const r of T.rows){const R=ws.addRow([r.n,r.w,...r.c.map(x=>x.t===''?null:/^\d+$/.test(x.t)?+x.t:x.t)]);if(r.f)for(const i of[1,2]){R.getCell(i).fill=fl(r.f);R.getCell(i).font=fo(1)}r.c.forEach((x,i)=>{if(x.f)R.getCell(i+3).fill=fl(x.f)})}
  /* ILOŚĆ liczy się sama: wszystko oprócz 0, X i pustych, tylko dni tego miesiąca */
  const a=T.rows.findIndex(r=>r.in)+2,b=a+T.rows.filter(r=>r.in).length-1,S=ws.addRow(['ILOŚĆ','',...T.sum.map((v,i)=>{const c=ws.getColumn(i+3).letter,z=c+a+':'+c+b;return{formula:`COUNTA(${z})-COUNTIF(${z},0)-COUNTIF(${z},"X")`,result:v}})]);
  for(let j=1;j<=n;j++){S.getCell(j).fill=fl(RJ.sum);S.getCell(j).font=fo(1)}
  ws.eachRow((r,i)=>{r.height=16;for(let j=1;j<=n;j++){const c=r.getCell(j);c.alignment={horizontal:'center',vertical:'middle'};c.border={top:bo,left:bo,bottom:bo,right:bo};if(!c.font?.name)c.font=fo(i===1)}});ws.mergeCells(S.number,1,S.number,2);
  T.leg.forEach((t,i)=>{const r=S.number+2,c=3+i*2;ws.mergeCells(r,c,r,c+1);const x=ws.getCell(r,c);x.value=t.t;x.fill=fl(t.f);x.font=fo();x.alignment={horizontal:'center',vertical:'middle'}});
  return new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
