// 날씨 계산. 화면과 네트워크를 쓰지 않는다 (test/weather.test.mjs에서 시험)
// 값은 [최저, 최고, 체감 최저, 체감 최고]. 여행 날짜는 요청에 넣지 않고, 16일치를 받아 기기에서 고른다
const WEATHER=(()=>{const V=['temperature_2m_min','temperature_2m_max','apparent_temperature_min','apparent_temperature_max'],H=36e5;
const URL_='https://api.open-meteo.com/v1/forecast?latitude=31.2&longitude=121.5&daily='+V+'&timezone=Asia%2FShanghai&forecast_days=16';
const today=now=>new Date(now+8*H).toISOString().slice(0,10),left=(d,now)=>(Date.parse(d)-Date.parse(today(now)))/864e5;
// 여행일이 하나라도 예보 범위에 들고, 받은 지 3시간이 지났을 때만 받는다
const due=(dates,at,now)=>dates.some(d=>left(d,now)>=0&&left(d,now)<16)&&!(now>=at&&now-at<3*H);
const pick=(j,dates)=>{const o={},t=j?.daily;(t?.time||[]).forEach((d,i)=>{const v=V.map(k=>t[k]?.[i]);if(dates.includes(d)&&v.every(Number.isFinite))o[d]=v});return o};
// 상하이 1월 기온에 맞춘 구간
const band=t=>{t=Math.round(t);return t<0?0:t<5?1:t<10?2:t<15?3:4};
const deg=t=>String(Math.round(t)||0).replace('-','−')+'°';
return{URL:URL_,today,due,pick,band,deg}})();
