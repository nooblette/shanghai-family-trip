// 일정 계산. 화면, 저장소, 네트워크를 쓰지 않는 순수 함수만 둔다 (test/plan.test.mjs에서 시험)
// 장소: {id,k(지점),n(이름),p:[위도,경도](고덕 좌표),t(시작,분),d(체류,분),c(종류),hrs:[[열림,닫힘,입장마감]],off:[쉬는 요일],
//        lo(가장 이른 시작),by(가장 늦은 시작),af(먼저 와야 할 장소),e('s' 맨 앞,'e' 맨 뒤),lk(항공편),res('plan' 예정,'done' 완료),tel}
const PLAN=(()=>{
const up5=m=>Math.ceil(m/5)*5,hm=m=>{m=Math.round(m);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')},
 toMin=s=>{const m=/^(\d{1,2}):(\d{2})$/.exec(s||'');return m?+m[1]*60+ +m[2]:null};
const KIND={see:['관광',60],meal:['식사',70],cafe:['카페',45],shop:['쇼핑',45],night:['전망, 야경',40],snack:['간식',30],etc:['기타',45]};
const MEAL=[[420,630],[660,870],[1020,1320]],LATE=1410;
const minStay=s=>s.d<=15?s.d:Math.max(15,Math.round(s.d*.6/5)*5);
// 좌표
const dist=(a,b)=>{const r=Math.PI/180,x=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742000*Math.asin(Math.sqrt(x))};
const shift=([la,lo])=>{const x=lo-105,y=la-35,P=Math.PI,s=Math.sin,q=Math.sqrt(Math.abs(x)),w=(20*s(6*x*P)+20*s(2*x*P))*2/3;
 let a=-100+2*x+3*y+.2*y*y+.1*x*y+.2*q+w+(20*s(y*P)+40*s(y/3*P))*2/3+(160*s(y/12*P)+320*s(y*P/30))*2/3;
 let o=300+x+2*y+.1*x*x+.1*x*y+.1*q+w+(20*s(x*P)+40*s(x/3*P))*2/3+(150*s(x/12*P)+300*s(x/30*P))*2/3;
 const r=la/180*P,m=1-.00669342162296594323*s(r)**2,z=Math.sqrt(m);
 return[a*180/(6378245*(1-.00669342162296594323)/(m*z)*P),o*180/(6378245/z*Math.cos(r)*P)]};
const toGcj=p=>{const d=shift(p);return[p[0]+d[0],p[1]+d[1]]};
const toWgs=p=>{let w=p;for(let i=0;i<4;i++){const g=toGcj(w);w=[w[0]+p[0]-g[0],w[1]+p[1]-g[1]]}return w};
// 지도 주소에서 좌표와 이름 꺼내기. 중국 안에서는 구글도 고덕과 같은 좌표계(GCJ-02)를 쓴다
const SHORT=/^(maps\.app\.goo\.gl|goo\.gl|surl\.amap\.com)$/,GOOG=/^(www\.|maps\.)?google\.(com|co|cat)(\.[a-z]{2}|\.[a-z]{2,3})?$|^(www\.|maps\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/,AMAP=/(^|\.)amap\.com$/;
const parseLink=text=>{const raw=(/https?:\/\/[^\s<>"']+/.exec(text||'')||[])[0];if(!raw)return{why:'none'};
 let u;try{u=new URL(raw)}catch{return{why:'none'}}
 const h=u.hostname,q=u.searchParams,num=(a,b)=>{a=+a;b=+b;return a>=-90&&a<=90&&Math.abs(b)<=180&&(a||b)?[a,b]:null},dec=s=>{try{return decodeURIComponent(s.replace(/\+/g,' '))}catch{return s}};
 const base={url:u.href};if(SHORT.test(h))return{...base,why:'short'};
 if(GOOG.test(h)){let p=null,path=u.pathname+u.search;const all=[...path.matchAll(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/g)].pop(),nm=/\/place\/([^/@]+)/.exec(u.pathname);
  if(all)p=num(all[1],all[2]);
  if(!p)for(const k of['q','query','ll','destination']){const m=/^(?:loc:)?\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)$/.exec(q.get(k)||'');if(m){p=num(m[1],m[2]);break}}
  const name=nm?dec(nm[1]):/^-?\d/.test(q.get('q')||'')?'':q.get('q')||q.get('query')||'';if(p)return{...base,p,name,src:'google'};
  if(q.get('ftid')||/!1s0x[0-9a-f]+:0x[0-9a-f]+/i.test(path)||q.get('cid'))return{...base,name,why:'short'};
  const c=/@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(u.pathname);return c&&nm?{...base,p:num(c[1],c[2]),name,src:'google',rough:true}:{...base,name,why:'coord'}}
 if(AMAP.test(h)){const pair=(s,flip)=>{const m=/^(-?\d+\.\d+),(-?\d+\.\d+)/.exec(s||'');return m?flip?num(m[2],m[1]):num(m[1],m[2]):null},f=(q.get('p')||'').split(',');
  if(f.length>=3&&num(f[1],f[2]))return{...base,p:num(f[1],f[2]),name:f[3]||'',addr:f[4]||'',src:'amap'};
  let p=pair(q.get('position'),1)||pair(q.get('lnglat'),1)||pair(q.get('to'),1)||pair(q.get('q')),name=q.get('name')||'';
  if(q.get('to'))name=q.get('to').split(',')[2]||'';if(q.get('q'))name=q.get('q').split(',').slice(2).join(',');
  if(!p&&q.get('dlat')){p=num(q.get('dlat'),q.get('dlon'));name=q.get('dname')||''}
  return p?{...base,p,name,src:'amap'}:{...base,name,why:'coord'}}
 return{...base,why:'host'}};
// 이동 추정: 직선거리에서 길 거리를 어림하고, 시내 정체를 더한 시간
const WALK=1200;
const guess=(a,b)=>{const m=dist(a,b);if(m<150)return null;const w=m*1.3;if(w<=WALK)return{m:Math.round(w),min:Math.max(1,Math.round(w/72)),mode:'foot',est:1};return carLeg(m*1.4)};
const carLeg=(m,sec=0)=>{const k=m/1000;return{m:Math.round(m),min:Math.max(Math.round(sec/60),Math.round(k<=10?9+2.8*k:37+.75*(k-10))),mode:'car',est:1}};
// 경로 서버가 준 거리가 직선에 비해 지나치게 길면 쓰지 않는다
const sane=(a,b,m,mode)=>{const s=dist(a,b);return m>=s*.8&&m<=(mode==='foot'?Math.max(s*2.5,s+500):Math.max(s*3.5,s+3000))};
const fare=(m,min)=>{const k=m/1000,lo=14+Math.max(0,Math.min(k,15)-3)*2.7+Math.max(0,k-15)*4.05;return[Math.round(lo),Math.round(lo+min/12*4.05)]};
// 하루를 순서대로 계산한다
const held=s=>!!(s.lk==='flight'||s.res==='done');
const schedule=(list,ctx,wd)=>{const out=[],legs=[],issues=[];let prev=null,wait=0,push=0,travel=0;
 const say=(s,code,text,hard)=>issues.push({id:s.id,code,text,hard:!!hard});
 for(const s of list){const g=prev?ctx.leg(prev,s):null,arr=prev?prev.t+prev.d+(g?g.min:0):s.t;let t=s.t;
  if(g)travel+=g.min;legs.push(g);
  if(held(s)){if(arr>s.t){say(s,s.lk?'flight':'late',`${s.n}: ${hm(s.t)}까지 갈 수 없습니다. 도착 예상 ${hm(arr)}`,!!s.lk);t=arr}}
  else{t=Math.max(t,prev?up5(arr):t,s.lo||0);
   if(s.c==='meal'&&!MEAL.some(([a,b])=>t>=a&&t<=b)){const w=MEAL.find(([a])=>a>t&&a-t<=60);if(w)t=w[0]}
   if((s.off||[]).includes(wd))say(s,'closed',`${s.n}: 이날은 쉽니다`);
   else if(s.hrs?.length){const fits=s.hrs.map(([o,c,l])=>({x:Math.max(t,o),c,l:l??c-Math.min(s.d,15)})).find(w=>w.x<=w.l&&w.x+s.d<=w.c);
    if(fits&&fits.x-t<=90)t=fits.x;else say(s,'hours',`${s.n}: ${hm(t)}–${hm(t+s.d)}은 영업시간이나 입장 마감에 맞지 않습니다`)}
   if(s.c==='meal'&&!MEAL.some(([a,b])=>t>=a&&t<=b))say(s,'meal',`${s.n}: ${hm(t)}은 보통 식사 시간이 아닙니다`);
   if(s.by!=null&&t>s.by)say(s,'by',`${s.n}: 늦어도 ${hm(s.by)}까지 가야 하는데 ${hm(t)}이 됩니다`,s.lk);
   if(s.ask&&t>s.ask)say(s,'ask',`${s.n}: ${hm(s.ask)}에는 시작할 수 없어 ${hm(t)}으로 잡았습니다`)}
  push+=Math.max(0,t-s.t);if(prev)wait+=Math.max(0,t-arr);prev={...s,t};out.push(prev)}
 const back=prev&&!prev.lk&&ctx.home&&prev.k!==ctx.home.k?ctx.leg(prev,ctx.home):null;if(back)travel+=back.min;
 const end=prev?prev.t+prev.d+(back?back.min:0):0;if(prev&&!prev.lk&&end>LATE)say(prev,'night',`하루가 ${hm(end)}에 끝납니다`);
 return{list:out,legs,back,issues,travel,wait,push,end}};
const bad=r=>r.issues.reduce((n,i)=>n+(i.hard?1e6:i.code==='late'?1e5:i.code==='night'?300:1000),0);
// 순서 규칙: 맨 앞과 맨 뒤, 먼저 와야 할 장소
const legal=l=>{let z=0;for(let i=0;i<l.length;i++){const r=l[i].e==='s'?0:l[i].e==='e'?2:1;if(r<z)return false;z=r;if(l[i].af&&l.slice(i+1).some(x=>x.id===l[i].af))return false}return true};
// 순서를 바꾼 곳부터는 원래 시각 대신 갈 수 있는 가장 빠른 시각으로 다시 잡는다
const reflow=(l,from)=>{const i=l.findIndex((s,n)=>s.id!==from[n]?.id);return i<0?l:l.map((s,n)=>n<i||held(s)||s.e||s.ask?s:{...s,t:s.lo||0})};
const improve=(list,ctx,wd,cost,stay=[])=>{let best=list,bc=cost(schedule(list,ctx,wd)),go=true;const free=s=>!s.e&&!held(s)&&!stay.includes(s.id);
 for(let n=0;go&&n<8;n++){go=false;let cand=null;
  for(let i=0;i<best.length;i++){if(!free(best[i]))continue;for(let j=0;j<best.length;j++){if(i===j)continue;
   for(const swap of[0,1]){if(swap&&(j<i||!free(best[j])))continue;const l=[...best];if(swap)[l[i],l[j]]=[l[j],l[i]];else l.splice(j,0,l.splice(i,1)[0]);if(!legal(l))continue;
    const f=reflow(l,list),c=cost(schedule(f,ctx,wd));if(c<bc-1e-6){bc=c;cand=f}}}}
  if(cand){best=cand;go=true}}
 return best};
const score=r=>bad(r)+r.travel+r.wait*.2+r.push*.05;
// 예약과 항공편을 지키게 맞춘다: 순서 변경 → 체류시간 단축 → 예약 시각 제안. 항공편은 막는다
const settle=(list,ctx,wd,stay,before)=>{const notes=[];let r=schedule(list,ctx,wd);const miss=x=>x.issues.filter(i=>i.code==='late'||i.hard);
 if(miss(r).length){const b=improve(list,ctx,wd,score,stay),rb=schedule(b,ctx,wd);
  const swap=()=>{notes.push(rb.list.every((s,i)=>s.id===list[i].id)?'정해진 시각을 지키려고 앞 일정의 시작 시각을 당겼습니다':'정해진 시각을 지키려고 다른 일정의 순서를 바꿨습니다');return{r:rb,notes}},mild=x=>bad(x)<=(before?bad(before):0);
  if(!miss(rb).length&&mild(rb))return swap();
  const squeeze=l=>{l=l.map(s=>({...s}));const cut={};for(let n=0;n<400;n++){const x=schedule(l,ctx,wd),m=miss(x);if(!m.length)return{l,x,cut};
   const at=l.findIndex(s=>s.id===m[0].id),c=l.slice(0,at).filter(s=>!held(s)&&!s.lk&&!s.e&&s.d-5>=minStay(s.o?{d:s.o}:s)).sort((a,b)=>b.d-a.d)[0];if(!c)return null;c.o=c.o||c.d;c.d-=5;cut[c.id]=[c.n,c.o,c.d]}return null};
  const q=squeeze(list)||squeeze(b);
  // 순서를 바꾸면 너무 늦게 끝나는 등 새 문제가 생길 때는 체류시간을 줄이는 쪽을 먼저 본다
  if(!miss(rb).length&&!(q&&bad(q.x)<bad(rb)))return swap();
  if(q){q.x.list.forEach(s=>delete s.o);notes.push('정해진 시각을 지키려고 체류시간을 줄였습니다: '+Object.values(q.cut).map(([n,o,d])=>`${n} ${o}분 → ${d}분`).join(', '));return{r:q.x,notes}}
  const hard=miss(r).filter(i=>i.hard);
  if(hard.length){const out=list.filter(s=>!s.lk&&!s.e&&!miss(schedule(list.filter(x=>x!==s),ctx,wd)).some(i=>i.hard)).map(s=>s.n);
   return{r,notes,block:`항공편 시간에 맞출 수 없어 적용할 수 없습니다. ${out.length?'다음 중 한 곳을 빼야 합니다: '+out.join(', '):'두 곳 이상을 빼거나 다른 날로 옮겨야 합니다.'}`}}
  const moves=[];let l=list;for(let n=0;n<5;n++){const i=miss(schedule(l,ctx,wd)).find(i=>i.code==='late');if(!i)break;const s=l.find(x=>x.id===i.id),free=l.map(x=>x===s?{...x,res:'plan'}:x),at=schedule(free,ctx,wd).list.find(x=>x.id===s.id);
   moves.push({id:s.id,n:s.n,from:s.t,to:at.t,tel:s.tel||'',why:'앞 일정을 마치고 이동하면 예약 시각보다 늦게 도착합니다'});l=l.map(x=>x===s?{...x,res:'plan',t:at.t,was:s.t}:x)}
  return{r:schedule(l,ctx,wd),notes,moves}}
 // 이번 변경 때문에 동선이 많이 나빠졌을 때만 순서를 다시 짠다
 const b=improve(list,ctx,wd,score,stay),rb=schedule(b,ctx,wd),gain=r.travel-rb.travel,was=before?before.travel-schedule(improve(before.list,ctx,wd,score),ctx,wd).travel:0;
 if(b!==list&&bad(rb)<=bad(r)&&gain-was>=20&&gain>=r.travel*.2){if(stay.length||b.some(s=>s.ask))notes.push(`다른 순서로 가면 이동이 약 ${Math.round(gain)}분 줄어듭니다`);else{notes.push(`돌아가는 길이 길어 순서를 다시 짰습니다. 이동이 약 ${Math.round(gain)}분 줄어듭니다`);return{r:rb,notes}}}
 return{r,notes}};
const insert=(l,s,i)=>{const x=[...l];x.splice(i,0,s);return x};
const spots=l=>{const a=l.filter(s=>s.e==='s').length,z=l.length-l.filter(s=>s.e==='e').length;return Array.from({length:z-a+1},(_,i)=>a+i)};
// 지운 만큼 뒤 일정을 당긴다. 밤이 되어야 하는 곳과 예약은 그대로 둔다
const take=(l,id,ctx)=>{const i=l.findIndex(s=>s.id===id),s=l[i],a=l[i-1],b=l[i+1],g=(x,y)=>x&&y?ctx.leg(x,y)?.min||0:0,rest=l.filter(x=>x!==s).map(x=>x.af===id?{...x,af:undefined}:x);
 const free=b?Math.max(0,b.t-(a?a.t+a.d+g(a,b):s.t)):0;
 return rest.map((x,n)=>n<i||held(x)||x.e||x.ask?x:{...x,t:Math.max(x.lo||0,Math.ceil((x.t-free)/5)*5)})};
// op: {do:'add',stop,day?,at?} {do:'del',id} {do:'edit',id,patch,day?,at?}. at은 그날 목록에서의 위치
const change=(days,op,ctx)=>{let next=days.map(l=>l.map(s=>{const{ask,...x}=s;return x}));const where=id=>next.findIndex(l=>l.some(s=>s.id===id)),touched=new Set(),stay=[];let notes=[],moves=[],block='',picked=null;
 // 공항 도착을 늦추거나 영업시간을 모르는 곳을 이른 아침에 넣는 자리는 뒤로 미룬다
 const rush=(r,l,id)=>r.list.reduce((n,x,i)=>n+(x.lk==='air'?(x.t-l[i].t)*3:x.id===id&&!x.hrs&&x.t<540?40:0),0);
 const place=(s,day,at)=>{let best=null;const ds=day==null?next.map((_,i)=>i):[day];
  for(const d of ds)for(const i of at==null?spots(next[d]):[at]){const l=insert(next[d],s,i);if(!legal(l))continue;const r0=schedule(next[d],ctx,ctx.wd[d]),r=schedule(l,ctx,ctx.wd[d]),c=bad(r)-bad(r0)+r.travel-r0.travel+(r.push-r0.push)*.05+rush(r,l,s.id);if(!best||c<best.c)best={c,d,i,l}}
  if(!best){block='그 위치에는 넣을 수 없습니다. 먼저 해야 할 일정이나 맨 앞·맨 뒤 일정과 순서가 바뀝니다.';return}
  next[best.d]=best.l;touched.add(best.d);picked=best;if(at!=null)stay.push(s.id)};
 if(op.do==='add')place({t:0,...op.stop},op.day,op.at);
 if(op.do==='del'){const d=where(op.id);next[d]=take(next[d],op.id,ctx);touched.add(d)}
 if(op.do==='edit'){const d=where(op.id),i=next[d].findIndex(s=>s.id===op.id),s={...next[d][i],...op.patch};if(op.patch?.t!=null)s.ask=op.patch.t;
  const same=(op.day==null||op.day===d)&&op.at==null;touched.add(d);
  if(same)next[d]=next[d].map(x=>x.id===op.id?s:x);
  else{next[d]=op.day===d?next[d].filter(x=>x.id!==op.id):take(next[d],op.id,ctx);if(op.day!=null&&op.day!==d&&op.patch?.t==null)s.t=0;else if(op.at!=null&&op.patch?.t==null)s.t=s.lo||0;
   if(s.af&&!next[op.day??d].some(x=>x.id===s.af))delete s.af;place(s,op.day??d,op.at)}}
 const view=[];for(const d of[...touched].sort()){const before=schedule(days[d],ctx,ctx.wd[d]),z=settle(next[d],ctx,ctx.wd[d],stay,before);next[d]=z.r.list;notes.push(...z.notes);moves.push(...(z.moves||[]));block=block||z.block||'';view[d]={before,after:z.r}}
 next=next.map(l=>l.map(s=>{const{ask,...x}=s;return x}));
 return{days:next,touched:[...touched].sort(),view,notes:[...new Set(notes)],moves,block,picked}};
return{KIND,hm,toMin,dist,toGcj,toWgs,parseLink,guess,carLeg,sane,fare,schedule,change,legal,minStay,spots}})();
