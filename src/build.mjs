// node src/build.mjs : config.local.json을 읽어 잠긴 일정 HTML과 Supabase용 SQL을 만든다
import{readFileSync as rd,writeFileSync as wr,existsSync,mkdirSync}from'node:fs';import{webcrypto as wc}from'node:crypto';
const at=p=>new URL(p,import.meta.url),t=p=>rd(at(p),'utf8'),cf=at('../config.local.json');
if(!existsSync(cf))throw new Error('config.local.json이 없습니다. src/config.example.json을 복사해 채우세요.');
const c=JSON.parse(rd(cf,'utf8'));
if(!/^sb_publishable_/.test(c.publishableKey))throw new Error('publishable 키만 쓸 수 있습니다. secret 키는 넣지 마세요.');
const b=u=>Buffer.from(u).toString('base64');
if(!c.contentKey){c.contentKey=b(wc.getRandomValues(new Uint8Array(32)));wr(cf,JSON.stringify(c,null,2)+'\n',{mode:0o600})}
const html=t('body.html'),iv=wc.getRandomValues(new Uint8Array(12)),k=await wc.subtle.importKey('raw',Buffer.from(c.contentKey,'base64'),'AES-GCM',false,['encrypt']);
const box=await wc.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify({html,js:['plan.js','sync.js','weather.js','app.js','edit.js'].map(t).join('\n')})));
const v={CSS:t('style.css'),SKY:html.match(/<svg class="sky"[\s\S]*?<\/svg>/)[0],BOX:b(box),URL:JSON.stringify(c.supabaseUrl),PUB:JSON.stringify(c.publishableKey),IV:JSON.stringify(b(iv))};
const page=v=>t('shell.html').replace(/\{\{(\w+)\}\}/g,(_,n)=>v[n]);
wr(at('../상하이_2박3일_여행일정.html'),page(v));
// 저장소에 올리는 판: 본문은 암호문이고 URL과 키는 배포할 때 GitHub Secrets에서 채운다
mkdirSync(at('../site'),{recursive:true});wr(at('../site/index.html'),page({...v,URL:'"__SUPABASE_URL__"',PUB:'"__SUPABASE_PUBLISHABLE_KEY__"'}));
wr(at('../supabase_설정.local.sql'),t('schema.sql').replace('__CONTENT_KEY__',c.contentKey),{mode:0o600});
console.log('완료');
