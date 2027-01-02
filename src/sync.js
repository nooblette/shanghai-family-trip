// 바뀐 일정의 저장과 동기화. 날짜별로 한 건이며, 본문 열쇠로 암호화한 글자만 서버에 보낸다
// io: {get(),set(문자열),rpc(이름,값),enc(값)->글자,dec(글자)->값,now()}
const PLANSYNC=(io,on)=>{const KEYS=['d1','d2','d3'];let D={},st='idle',busy=null,again=false;
 try{const x=JSON.parse(io.get()||'null');if(x?.D)D=x.D}catch{}
 const store=()=>{try{io.set(JSON.stringify({D}));return true}catch{return false}};
 const state=s=>{st=s;on.state?.(s)};
 const api={get:k=>D[k]?.v??null,at:k=>D[k]?.ts||0,state:()=>st,dirty:()=>KEYS.some(k=>D[k]?.dirty),
  // 여러 날짜를 한 번에 바꾼다. v가 null이면 원래 일정
  put(map){for(const[k,v]of Object.entries(map))D[k]={v,ts:Math.max(io.now(),(D[k]?.ts||0)+1),base:D[k]?.dirty?D[k].base:D[k]?.ts||0,dirty:true};const ok=store();return ok},
  async sync(){if(busy){again=true;return busy}busy=run();try{await busy}finally{busy=null}if(again){again=false;return api.sync()}}};
 const run=async()=>{try{
   const pull=await io.rpc('trip_plan_sync',{p_token:io.token,p_changes:[]});if(pull.why==='token'){state('token');return}if(!pull.ok)throw 0;
   const over=[],lost=[],fresh={};
   for(const r of pull.items){const m=D[r.k];if(!KEYS.includes(r.k)||m&&!m.dirty&&m.ts===r.ts)continue;
    if(m?.dirty){if(r.ts>m.ts)lost.push(r.k);else{if(r.ts!==m.base)over.push(r.k);continue}}
    fresh[r.k]={v:await io.dec(r.v),ts:r.ts}}
   const sent=KEYS.filter(k=>D[k]?.dirty&&!fresh[k]).map(k=>({k,ts:D[k].ts,x:D[k].v}));
   if(sent.length){const body=[];for(const s of sent)body.push({k:s.k,ts:s.ts,v:await io.enc(s.x)});
    const r=await io.rpc('trip_plan_sync',{p_token:io.token,p_changes:body});if(!r.ok)throw 0;
    for(const s of sent){const got=r.items.find(i=>i.k===s.k),m=D[s.k];if(!got)continue;if(got.ts>s.ts&&m.ts===s.ts){lost.push(s.k);fresh[s.k]={v:await io.dec(got.v),ts:got.ts}}
     else if(m.ts===s.ts){delete m.dirty;delete m.base;m.ts=got.ts}else m.base=got.ts}}
   // 기다리는 동안 이 기기에서 또 바꾼 날짜는 덮지 않는다
   const diff=[];for(const[k,v]of Object.entries(fresh)){const m=D[k];if(m?.dirty&&m.ts>v.ts)continue;if(JSON.stringify(m?.v??null)!==JSON.stringify(v.v))diff.push(k);D[k]=v}
   store();if(diff.length||lost.length||over.length)on.change?.({diff,lost,over});state('ok');if(api.dirty())again=true;
  }catch(e){state(e?.status===404?'setup':'offline')}};
 return api};
