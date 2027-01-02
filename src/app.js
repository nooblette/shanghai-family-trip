
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
let tt;const toast=(m,undo,ms=undo?7000:2200)=>{const t=$('#toast'),b=$('button',t);$('span',t).textContent=m;b.hidden=!undo;b.onclick=()=>{undo();t.hidden=true};t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,ms)};
// 탭
const tabs=$$('nav button');
const show=id=>{if(!tabs.some(b=>b.dataset.t===id))id='all';$('.top').dataset.t=id;tabs.forEach(b=>{const on=b.dataset.t===id;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;$('#'+b.dataset.t).hidden=!on});maps.forEach(m=>m.fit())};
const go=id=>{history.replaceState(null,'','#'+id);show(id);const y=$('.top').offsetHeight;if(scrollY>y)scrollTo(0,y)};
tabs.forEach((b,i)=>{b.onclick=()=>go(b.dataset.t);b.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=tabs[(i+d+tabs.length)%tabs.length];n.focus();go(n.dataset.t)}}});
$$('.go').forEach(b=>b.onclick=()=>go(b.dataset.go));
// 지도: 확대, 이동, 핀 크기 고정. 축소하면 상하이권(gm), 중국 전체(gf) 층이 드러난다
const NS='http://www.w3.org/2000/svg',sv=(t,a,x='')=>{const e=document.createElementNS(NS,t);for(const n in a)e.setAttribute(n,a[n]);e.textContent=x;return e},GEO=JSON.parse($('.geo').dataset.l);
let scrolled=0;addEventListener('scroll',()=>scrolled=Date.now(),{passive:true});
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
const maps=$$('.mapbox').map(box=>{
 const svg=$('svg',box),W=+svg.dataset.w,H=+svg.dataset.h;let pins=$$('.pin',svg),k=1,cx=W/2,cy=H/2,raf=0;
 const hp=pins.find(p=>p.dataset.k==='hotel'),ox=+hp.dataset.x,oy=+hp.dataset.y,um=2**(svg.dataset.z-10),uf=2**(svg.dataset.z-8),det=$('.det',svg),rts=$('.rts',svg);
 const layer=(id,u)=>{const e=sv('use',{href:'#'+id,transform:`translate(${ox} ${oy}) scale(${u})`});svg.insertBefore(e,det);return e},gf=layer('gf',uf),gm=layer('gm',um);
 const labs=[['m',um],['f',uf]].flatMap(([l,u])=>GEO[l].map(([t,n,x,y])=>{const g=sv('g',{class:'gl '+t}),h=n.length*(t==='c'?11:12)+4;if(t==='c')g.append(sv('circle',{r:2.6}));g.append(sv('text',t==='c'?{x:7,y:4}:{'text-anchor':'middle',y:4},n));svg.insertBefore(g,pins[0]);return{g,l,x:ox+x*u,y:oy+y*u,h,c:t==='c'}}));
 const mx=ox,my=oy;let span=0;const measure=()=>{const a=pins.map(p=>+p.dataset.x),b=pins.map(p=>+p.dataset.y);span=Math.hypot(Math.max(...a)-Math.min(...a),Math.max(...b)-Math.min(...b));return[a,b]};measure();
 const trip=sv('g',{class:'trip',tabindex:0,role:'button','aria-label':'여행지로 확대'});trip.append(sv('path',{d:'M0 0l-9-14a13 13 0 1 1 18 0z'}),sv('circle',{cy:-22,r:4.5}),sv('text',{'text-anchor':'middle',y:15}));svg.append(trip);
 const boxed=(v,u)=>{const x=ox+v[0]*u,y=oy+v[1]*u,X=ox+v[2]*u,Y=oy+v[3]*u;return[Math.min(W/(X-x),H/(Y-y)),(x+X)/2,(y+Y)/2]},kmin=boxed(GEO.vc,uf)[0]*.9,[bx,by,bX,bY]=GEO.mb;
 let home=[1,W/2,H/2];const atHome=()=>Math.abs(k/home[0]-1)<1e-6;
 const fit=()=>{const w=W/k,h=H/k;const hold=(c,S,s)=>Math.min(Math.max(S-s/2,s/2),Math.max(Math.min(S-s/2,s/2),c));cx=hold(cx,W,w);cy=hold(cy,H,h);svg.setAttribute('viewBox',`${cx-w/2} ${cy-h/2} ${w} ${h}`);const z=!atHome();box.classList.toggle('in',z);$('.all',box).hidden=!z;
  const s=w/(svg.clientWidth||W),far=w>(bX-bx)*um*.95||h>(bY-by)*um*.95,one=span/s<(pins.length<3?40:90),L=(cx-w/2)/s,T=(cy-h/2)/s,wd=w/s,hd=h/s;
  gm.style.display=far?'none':'';gf.style.display=far||k<1?'':'none';det.style.display=k<.3?'none':'';det.classList.toggle('sm',k<.75);rts.style.display=one?'none':'';trip.style.display=one?'':'none';pins.forEach(p=>p.style.display=one?'none':'');
  const used=one?[[mx/s-13,my/s-36,26,36],[mx/s-(far?42:22),my/s+2,far?84:44,17]]:pins.map(p=>[p.dataset.x/s-13,p.dataset.y/s-31,26,31]);
  if(one){trip.setAttribute('transform',`translate(${mx} ${my}) scale(${s})`);trip.lastChild.textContent=far?'상하이 여행지':'여행지'}
  pins.forEach(p=>{const x=+p.dataset.x,y=+p.dataset.y;p.setAttribute('transform',`translate(${x} ${y}) scale(${s})`);const l=$('.lb',p),n=l.textContent.length*11.5+6,edge=(cx+w/2-x)/s,edl=(x-cx+w/2)/s;
   const spots=[['middle',0,14,-n/2,2],['start',16,-12,14,-24],['end',-16,-12,-n-14,-24],['middle',0,-36,-n/2,-50],['start',-20,-36,-22,-50],['start',-20,14,-22,2],['end',20,14,-n+22,2],['end',20,-36,-n+22,-50],['start',-20,30,-22,18],['end',-15,-27,-n-13,-39],['start',15,-27,13,-39]];
   const ok=spots.find(q=>{const b=[x/s+q[3],y/s+q[4],n,17];return q[3]+n<edge&&-q[3]<edl&&!used.some(u=>b[0]<u[0]+u[2]&&u[0]<b[0]+b[2]&&b[1]<u[1]+u[3]&&u[1]<b[1]+b[3])&&used.push(b)});
   l.style.display=ok?'':'none';if(ok){l.setAttribute('text-anchor',ok[0]);l.setAttribute('x',ok[1]);l.setAttribute('y',ok[2])}});
  used.push([L,T+hd-26,110,26],[L+wd-250,T+hd-20,250,20]);
  labs.forEach(o=>{const X=o.x/s,Y=o.y/s,b=o.c?[X-5,Y-9,o.h+12,18]:[X-o.h/2,Y-9,o.h,18],vx=(cx-w/2)/s,vy=(cy-h/2)/s,on=k<.75&&(o.l==='f')===far&&b[0]>vx+2&&b[0]+b[2]<vx+w/s-2&&b[1]>vy+2&&b[1]+b[3]<vy+h/s-2&&!used.some(u=>b[0]<u[0]+u[2]&&u[0]<b[0]+b[2]&&b[1]<u[1]+u[3]&&u[1]<b[1]+b[3]);o.g.style.display=on?'':'none';if(on){used.push(b);o.g.setAttribute('transform',`translate(${o.x} ${o.y}) scale(${s})`)}});
  const mpp=156543.03*Math.cos(31.23*Math.PI/180)/2**svg.dataset.z*s;let n=10**Math.floor(Math.log10(mpp*70));n*=mpp*70/n>=5?5:mpp*70/n>=2?2:1;const sc=$('.sc',box);sc.textContent=n>=1000?n/1000+'km':n+'m';sc.style.width=n/mpp+'px';};
 const fly=([K,X,Y])=>{cancelAnimationFrame(raf);const a=k,x=cx,y=cy,t0=performance.now(),D=calm==='auto'?1:650;const f=t=>{let p=Math.min(1,Math.max(0,(t-t0)/D));p=p<.5?2*p*p:1-2*(1-p)**2;k=a*(K/a)**p;const q=Math.abs(K-a)<1e-9?p:(1/k-1/a)/(1/K-1/a);cx=x+(X-x)*q;cy=y+(Y-y)*q;if(p===1)k=K;fit();if(p<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
 const zoomAt=(X,Y,nk)=>{cancelAnimationFrame(raf);const r=svg.getBoundingClientRect(),fx=(X-r.left)/r.width-.5,fy=(Y-r.top)/r.height-.5,o=k;k=Math.min(8,Math.max(kmin,nk));if(Math.abs(k/home[0]-1)<.015){k=home[0];cx=home[1];cy=home[2];fit();return}cx+=fx*W*(1/o-1/k);cy+=fy*H*(1/o-1/k);fit()};
 $('.all',box).onclick=()=>fly(home);trip.onclick=()=>{if(moved<8)fly(home)};trip.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fly(home)}};
 svg.addEventListener('wheel',e=>{if(!e.ctrlKey&&(Date.now()-scrolled<250||e.deltaY>0&&k<=kmin)){scrolled=k<=kmin?scrolled:Date.now();return}e.preventDefault();const d=e.deltaY*(e.deltaMode===1?16:1);zoomAt(e.clientX,e.clientY,k*Math.exp(-Math.max(-120,Math.min(120,d))*(e.ctrlKey?.01:.003)))},{passive:false});
 svg.addEventListener('dblclick',e=>{if(!e.target.closest('.pin'))zoomAt(e.clientX,e.clientY,k*2)});
 const pt=new Map();let gap=0,moved=0,mid=null;
 svg.addEventListener('pointerdown',e=>{if(e.button)return;cancelAnimationFrame(raf);if(!pt.size)moved=0;pt.set(e.pointerId,[e.clientX,e.clientY]);gap=0;mid=null});
 addEventListener('pointermove',e=>{const o=pt.get(e.pointerId);if(!o)return;const s=W/k/svg.clientWidth,n=[e.clientX,e.clientY];moved+=Math.abs(n[0]-o[0])+Math.abs(n[1]-o[1]);pt.set(e.pointerId,n);
  if(pt.size===1){if(!atHome()){cx-=(n[0]-o[0])*s;cy-=(n[1]-o[1])*s;fit()}return}
  const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),c=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(mid){cx-=(c[0]-mid[0])*s;cy-=(c[1]-mid[1])*s}if(gap)zoomAt(c[0],c[1],k*d/gap);gap=d;mid=c});
 for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{pt.delete(e.pointerId);gap=0;mid=null});
 const sec=box.closest('.tab'),mark=key=>{pins.forEach(p=>p.classList.toggle('on',p.dataset.k===key));$$('.pl',sec).forEach(l=>l.classList.toggle('on',l.dataset.k===key))};
 
 const bind=()=>pins.forEach(p=>{const f=()=>{mark(p.dataset.k);$(`.pl[data-k="${p.dataset.k}"]`,sec)?.scrollIntoView({block:'center',behavior:calm})};p.onclick=()=>{if(moved<8)f()};p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}}});bind();
 sec.addEventListener('click',e=>{const b=e.target.closest('.no');if(!b)return;const key=b.closest('.pl').dataset.k,p=pins.find(p=>p.dataset.k===key);if(!p){toast('이 지도 범위 밖에 있습니다');return}mark(key);k=Math.max(k,2.2*home[0]);cx=+p.dataset.x;cy=+p.dataset.y;fit();if(innerWidth<960)box.scrollIntoView({block:'center',behavior:calm})});
 new ResizeObserver(fit).observe(box);
 // 바뀐 일정의 핀과 경로로 갈아 끼운다. 원래 지도 밖의 장소가 있으면 처음 크기를 그만큼 넓힌다
 const set=(nodes,lines)=>{pins.forEach(p=>p.remove());nodes.forEach(n=>svg.insertBefore(n,trip));pins=nodes;rts.innerHTML=lines;bind();const[a,b]=measure(),x0=Math.min(0,...a.map(v=>v-45)),y0=Math.min(0,...b.map(v=>v-75)),x1=Math.max(W,...a.map(v=>v+45)),y1=Math.max(H,...b.map(v=>v+35)),K=Math.min(1,W/(x1-x0),H/(y1-y0));
  home=[K,K===1?W/2:(x0+x1)/2,K===1?H/2:(y0+y1)/2];[k,cx,cy]=home;fit()};
 return{fit,set,svg,rts,ox,oy,z:+svg.dataset.z,pins:()=>pins}});
// 휴대폰에서는 고덕 앱으로 이어지는 길찾기 주소 사용
const PHONE=/Android|iPhone|iPad/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent));if(PHONE)$$('a[data-m]').forEach(a=>a.href=a.dataset.m);
// 주소 복사
document.addEventListener('click',async e=>{const b=e.target.closest('.cp');if(!b)return;const t=b.dataset.c;try{await navigator.clipboard.writeText(t)}catch{const a=el('textarea',{value:t});document.body.append(a);a.select();document.execCommand('copy');a.remove()}toast('복사했습니다')});
// 준비물
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const PERSON={'출발 전 준비':['입국신고서 작성 · 1월 15일(금)','여행자보험 가입 (카카오페이손해보험)','알리페이 사용자 인증','알리페이에 해외 결제 카드 등록','고덕지도 로그인','디디택시 로그인','eSIM 또는 로밍 신청','여권 유효기간 확인 (6개월 이상 권장)'],'준비물':['여권','휴대폰, 충전기, 케이블','보조배터리 (기내 반입만 가능)','해외 결제 카드, 위안화 소액','멀티 어댑터 (중국 220V)','겨울 외투, 목도리, 장갑','편한 신발','상비약, 휴지, 물티슈']};
const COMMON={'함께 확인할 것':['점도덕 일요일 아침 대기 상황','양꼬치 알리페이 원격 대기 등록 가능 여부','임시정부 유적지 운영시간과 입장료','홍쿠이자 대기 상황, 원격 대기 등록 여부','푸동공항 택시 승차 위치','호텔 체크아웃 시간','항공권·호텔 예약 확인서 저장','예원 등불축제 입장권 예매 · 1월 17일(일) 방문 · 1월 4일 할인표, 1월 8일 정가표']};
// 기본 항목은 모든 기기에서 같은 id를 쓴다. 그래야 서로 같은 항목으로 맞춰진다
const make=(id,name,g,o,fixed)=>({id,name,fixed:!!fixed,o,memo:'',groups:Object.entries(g).map(([t,i])=>({t,items:i.map((x,n)=>({id:'d'+n,t:x,d:false,o:n}))}))});
const fresh=()=>({users:[make('c','공통',COMMON,0,1),make('p1','여행자 1',PERSON,1),make('p2','여행자 2',PERSON,2)]});
const canon=v=>JSON.stringify(v,Object.keys(v).sort());
// 화면 상태 S <-> 항목 기록 M {k:{v,ts,dirty}}
const flat=s=>{const r={};for(const u of s.users){r['u:'+u.id]={n:u.name,f:u.fixed?1:0,o:u.o,g:u.groups.map(g=>g.t)};u.groups.forEach((g,gi)=>g.items.forEach(x=>r[`i:${u.id}:${gi}:${x.id}`]={t:x.t,d:x.d?1:0,o:x.o}))}return r};
const build=()=>{const by={};for(const[k,{v}]of Object.entries(M))if(k[0]==='u'&&!v.x)by[k.slice(2)]={id:k.slice(2),name:String(v.n),fixed:!!v.f,o:v.o,memo:memos[k.slice(2)]||'',groups:(v.g||[]).map(t=>({t:String(t),items:[]}))};
 for(const[k,{v}]of Object.entries(M))if(k[0]==='i'&&!v.x){const[,u,g,id]=k.split(':');by[u]?.groups[g]?.items.push({id,t:String(v.t),d:!!v.d,o:v.o})}
 const s=(a,b)=>a.o-b.o||(a.id<b.id?-1:1);S.users=Object.values(by).sort(s);S.users.forEach(u=>u.groups.forEach(g=>g.items.sort(s)));if(!S.users.some(u=>u.id===S.on))S.on=(S.users[1]||S.users[0])?.id};
const KEY='shanghai-trip-v2';let S=fresh(),M={},memos={},st=null;
for(const[k,v]of Object.entries(flat(S)))M[k]={v,ts:0};
const note=(at=Date.now())=>{const now=flat(S);let hit=false;
 for(const[k,v]of Object.entries(now))if(!M[k]||canon(M[k].v)!==canon(v)){M[k]={v,ts:at===1?1:Math.max(at,(M[k]?.ts||0)+1),dirty:true};hit=true}
 for(const k of Object.keys(M))if(!now[k]&&!M[k].v.x){M[k]={v:{x:1},ts:at===1?1:Math.max(at,M[k].ts+1),dirty:true};hit=true}
 return hit};
const say=t=>$('#store').textContent=t+' 메모는 이 기기에만 저장됩니다.';
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify({M,memos,on:S.on}))}catch{say('이 브라우저에는 저장할 수 없어 창을 닫으면 맞추지 못한 체크가 사라집니다.')}};
let timer;const save=()=>{S.users.forEach(u=>memos[u.id]=u.memo);const hit=note();store();if(hit){clearTimeout(timer);timer=setTimeout(sync,700)}};
try{st=JSON.parse(localStorage.getItem(KEY))}catch{}
if(st?.M){M=st.M;memos=st.memos||{};S.on=st.on;
 // 나중에 더한 공통 기본 항목 채우기. 지운 항목은 x 기록이 남아 있어 되살아나지 않는다
 for(const[k,v]of Object.entries(flat(fresh())))if(k.startsWith('i:c:')&&!M[k])M[k]={v,ts:0};
 build()}
else{// 예전 버전에서 이 브라우저에 저장한 체크 가져오기
 let o=null;try{o=JSON.parse(localStorage.getItem('shanghai-trip-v1'))}catch{}
 if(Array.isArray(o?.users)&&o.users.length){const free=['p1','p2'],take=n=>{const i=free.indexOf(n);return i<0?null:free.splice(i,1)[0]},ids=new Map();
  for(const u of o.users)if(u.fixed)ids.set(u,'c');else if(/^여행자 [12]$/.test(u.name))ids.set(u,take('p'+u.name.slice(-1)));
  for(const u of o.users)if(!ids.get(u))ids.set(u,free.shift()||u.id);
  const late=COMMON['함께 확인할 것'][7];S.users=o.users.map((u,n)=>{const id=ids.get(u),def=Object.values(u.fixed?COMMON:PERSON);if(u.id===o.on)S.on=id;memos[id]=u.memo||'';
   return{id,name:u.name,fixed:!!u.fixed,memo:u.memo||'',o:{c:0,p1:1,p2:2}[id]??10+n,groups:u.groups.map((g,gi)=>({t:g.t,items:g.items.map((x,i)=>{const d=(def[gi]||[]).indexOf(x.t);return{id:d<0?x.id:'d'+d,t:x.t,d:x.d,o:d<0?100+i:d}})}))}});
  const c0=S.users.find(u=>u.id==='c')?.groups[0];if(c0&&!c0.items.some(x=>x.id==='d7'))c0.items.push({id:'d7',t:late,d:false,o:7});note(1)}
 build()}
const cnt=u=>{const i=u.groups.flatMap(g=>g.items);return i.filter(x=>x.d).length+'/'+i.length};
const heads=()=>{const f=$('#addUser');$('#users').replaceChildren(...S.users.map(u=>{const b=el('button',{type:'button',onclick(){const again=S.on===u.id;S.on=u.id;save();draw();if(again)$('#nm')?.select()}},u.name,el('small',{},cnt(u)));b.setAttribute('role','tab');b.setAttribute('aria-selected',u.id===S.on);return b}),el('button',{type:'button',id:'plus',onclick(){f.hidden=!f.hidden;if(!f.hidden)$('#newUser').focus()}},'+ 사용자 추가'))};
const draw=()=>{heads();const u=S.users.find(x=>x.id===S.on),P=$('#panel');P.replaceChildren();
 if(u.fixed)P.append(el('div',{className:'who'},el('h3',{},u.name)));else{const n=el('input',{value:u.name,maxLength:20,id:'nm'});n.setAttribute('aria-label','여행자 이름');n.oninput=()=>{u.name=n.value.trim()||'이름 없음';save();heads()};n.onblur=()=>{n.value=u.name};n.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)n.blur()};
  const lb=el('label',{className:'name',title:'눌러서 이름 바꾸기'},n);lb.insertAdjacentHTML('beforeend','<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>');
  P.append(el('div',{className:'who'},lb,el('button',{type:'button',className:'btn del',onclick(){const i=S.users.indexOf(u);S.users.splice(i,1);S.on=(S.users[i]||S.users[i-1]).id;save();draw();toast(u.name+' 삭제됨',()=>{S.users.splice(i,0,u);S.on=u.id;save();draw()})}},'삭제')))}
 const C=el('div',{className:'cols'});
 u.groups.forEach((g,gi)=>{const ul=el('ul',{className:'ck'});
  const li=it=>{const c=el('input',{type:'checkbox',checked:it.d}),x=el('button',{type:'button',className:'x',onclick(){const i=g.items.indexOf(it);g.items.splice(i,1);save();draw();toast('항목 삭제됨',()=>{S.users.find(y=>y.id===u.id)?.groups[gi].items.push(it);save();draw()})}},'×');x.setAttribute('aria-label',it.t+' 삭제');c.onchange=()=>{it.d=c.checked;save();heads()};return el('li',{},el('label',{},c,el('span',{},it.t)),x)};
  ul.append(...g.items.map(li));const inp=el('input',{placeholder:'항목 추가',maxLength:80,id:'add'+gi});inp.setAttribute('aria-label',g.t+'에 항목 추가');
  const f=el('form',{className:'row'},inp,el('button',{className:'btn'},'추가'));f.onsubmit=e=>{e.preventDefault();const t=inp.value.trim();if(!t)return;const it={id:uid(),t,d:false,o:Date.now()};g.items.push(it);ul.append(li(it));inp.value='';save();heads()};
  C.append(el('div',{},el('h3',{},g.t),ul,f))});
 const m=el('textarea',{value:u.memo,id:'memo'});m.setAttribute('aria-label','메모');m.oninput=()=>{u.memo=m.value;save()};C.append(el('div',{},el('h3',{},'메모'),m));P.append(C)};
$('#addUser').onsubmit=e=>{e.preventDefault();const i=$('#newUser'),n=i.value.trim();if(!n){i.focus();return}const u=make(uid(),n,PERSON,Date.now());S.users.push(u);S.on=u.id;i.value='';e.target.hidden=true;save();draw();toast(n+' 추가됨')};
// 가족과 맞추기: 내가 바꾼 항목만 보내고 전체를 받는다
const typing=()=>document.activeElement?.matches('#panel input:not([type=checkbox]),#panel textarea');
let busy=false,again=false;
const sync=async()=>{if(busy){again=true;return}busy=true;clearTimeout(timer);
 const sent=Object.entries(M).filter(([,r])=>r.dirty).slice(0,300).map(([k,r])=>({k,v:r.v,ts:r.ts}));
 try{const r=await API.rpc('trip_sync',{p_token:API.token,p_changes:sent});
  if(r.why==='token'){API.lock('여행 코드가 바뀌었습니다. 새 코드를 입력하세요.');return}
  if(!r.ok)throw 0;
  for(const c of sent)if(M[c.k].ts===c.ts)delete M[c.k].dirty;
  if(!typing()){let diff=false;for(const{k,v,ts}of r.items){const m=M[k];if(m?.dirty)continue;if(!m||canon(m.v)!==canon(v))diff=true;M[k]={v,ts}}if(diff){build();draw()}}
  store();say('가족과 맞췄습니다. '+new Date().toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'})+' 기준입니다.');
  if(Object.values(M).some(r=>r.dirty))again=true;
 }catch{say('지금은 연결되지 않아 이 기기에만 저장했습니다. 연결되면 자동으로 맞춥니다.');again=false}
 finally{busy=false;if(again){again=false;timer=setTimeout(sync,700)}}};
$('#now').onclick=sync;$('#relock').onclick=()=>{if(confirm('이 기기를 잠글까요? 다시 보려면 인터넷 연결과 여행 코드가 필요합니다.'))API.lock()};
$('#panel').addEventListener('focusout',()=>setTimeout(()=>{if(!typing())sync()},300));
addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});setInterval(()=>{if(!document.hidden)sync()},20000);
draw();store();sync();addEventListener('hashchange',()=>show(location.hash.slice(1)));show(location.hash.slice(1)||'all');
// 날씨: 예보를 받은 날은 예보, 아니면 지난 10년 평균. 이 칸만 다시 그린다
{const KEY='shanghai-trip-wx',ds=$$('.tab[data-date]'),dates=ds.map(s=>s.dataset.date);let W={at:0,d:{}},busy=false;try{const w=JSON.parse(localStorage.getItem(KEY));if(w?.d)W=w}catch{}
const IC=[['영하, 두꺼운 외투와 방한용품','<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'],
 ['쌀쌀함, 장갑','<path d="M6 15.5V6.2A4.2 4.2 0 0 1 10.200 2h.6A4.200 4.200 0 0 1 15 6.200v3.600l1.500-1.700a2.200 2.200 0 0 1 3.400 2.800l-3.400 4.600z"/><rect x="5.500" y="17" width="11.500" height="5" rx="1.500"/>'],
 ['서늘함, 코트','<path d="M8.500 2 12 6.500 15.500 2l4 2L22 15h-3.300l-1.200-4.500V22h-4.800V9h-1.400v13H6.500V10.500L5.300 15H2L4.500 4z"/>'],
 ['선선함, 긴팔','<path d="M8.500 3a3.500 2.800 0 0 0 7 0l4 2L22 17h-3.300l-1.500-6.500V21H6.800V10.500L5.300 17H2L4.500 5z"/>'],
 ['포근함, 가벼운 옷','<circle cx="12" cy="12" r="5"/><path d="M12 1.800v2.400M12 19.800v2.400M1.800 12h2.400M19.800 12h2.400M4.800 4.800l1.700 1.700M17.500 17.500l1.700 1.700M4.800 19.200l1.700-1.700M17.500 6.500l1.700-1.700" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>']];
const cell=(n,t,f)=>{const b=WEATHER.band(t),s=el('span',{className:'t b'+b});s.innerHTML=`<svg viewBox="0 0 24 24" role="img" aria-label="${IC[b][0]}"><title>${IC[b][0]}</title>${IC[b][1]}</svg>`;s.append(el('span',{},n+' ',el('b',{},WEATHER.deg(t))),el('small',{},'체감 '+WEATHER.deg(f)));return s};
const paint=()=>ds.forEach(s=>{const f=W.d[s.dataset.date],v=f||s.dataset.avg.split(',').map(Number),t=new Date(W.at),box=$('.wx',s);box.replaceChildren(cell('최저',v[0],v[2]),cell('최고',v[1],v[3]),el('span',{className:'src'},f?`예보 · ${t.getMonth()+1}/${t.getDate()} ${t.getHours()}시 기준 · `:'지난 10년 평균 · ',el('a',{href:'https://open-meteo.com/',target:'_blank',rel:'noopener'},'Open-Meteo')))});
const load=async()=>{if(busy||!navigator.onLine||!WEATHER.due(dates,W.at,Date.now()))return;busy=true;try{const r=await fetch(WEATHER.URL,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout?.(10000)});if(!r.ok)throw 0;const d=WEATHER.pick(await r.json(),dates);if(Object.keys(d).length){W={at:Date.now(),d:{...W.d,...d}};try{localStorage.setItem(KEY,JSON.stringify(W))}catch{}paint()}}catch{}finally{busy=false}};
paint();load();addEventListener('online',load);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()})}
