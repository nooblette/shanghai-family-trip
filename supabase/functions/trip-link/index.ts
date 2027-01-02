// 지도 공유 링크를 좌표가 든 주소로 바꿔 주는 함수. 여행 코드로 연 기기만 쓸 수 있다
// 정해진 구글 지도와 고덕지도 주소만 열고, 받은 주소는 저장하거나 기록하지 않는다  
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "apikey, content-type", "access-control-allow-methods": "POST, OPTIONS" };
const say = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "content-type": "application/json", "cache-control": "no-store" } });
const GOOGLE = /^(www\.|maps\.)?google\.(com|[a-z]{2}|com?\.[a-z]{2})$/;
const allowed = (u) => u.protocol === "https:" && !u.port && !u.username && (u.hostname === "maps.app.goo.gl" || (u.hostname === "goo.gl" && u.pathname.startsWith("/maps")) ||
  GOOGLE.test(u.hostname) || /^((surl|wb|www|ditu|uri|m)\.)?amap\.com$/.test(u.hostname));
const done = (u) => /!3d-?\d+\.\d+!4d-?\d+\.\d+/.test(u.href) || /^[^,]*,\d+\.\d+,\d+\.\d+/.test(u.searchParams.get("p") || "") || /^\d+\.\d+,\d+\.\d+/.test(u.searchParams.get("position") || u.searchParams.get("to") || "") ||
  (GOOGLE.test(u.hostname) && /^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(u.searchParams.get("q") || ""));
const ftid = (u) => (/^0x[0-9a-f]+:0x[0-9a-f]+$/i.exec(u.searchParams.get("ftid") || "") || /0x[0-9a-f]+:0x[0-9a-f]+/i.exec(decodeURIComponent(u.pathname)) || [])[0];

const get = (u, redirect) => fetch(u, { redirect, headers: { "user-agent": "Mozilla/5.0", "accept-language": "ko" }, signal: AbortSignal.timeout(7000) });
const limited = async (r, max) => { const rd = r.body?.getReader(); let n = 0; const parts = []; if (rd) for (;;) { const { done: end, value } = await rd.read(); if (end) break; n += value.length; parts.push(value); if (n > max) { await rd.cancel(); break } } const all = new Uint8Array(n); let i = 0; for (const p of parts) { all.set(p, i); i += p.length } return new TextDecoder().decode(all) };

export async function expand(text) {
  let u; try { u = new URL(text) } catch { return { ok: false, why: "host" } }
  for (let i = 0; i < 7; i++) {
    if (u.hostname === "consent.google.com") { try { u = new URL(u.searchParams.get("continue") || "") } catch { return { ok: false, why: "coord" } } }
    if (u.protocol === "http:") u.protocol = "https:";
    if (!allowed(u)) return { ok: false, why: "host" };
    if (done(u)) return { ok: true, url: u.href };
    const id = GOOGLE.test(u.hostname) && ftid(u);
    if (id) { // 장소 번호만 있는 구글 주소: 지도 삽입 화면에서 좌표를 읽는다
      const r = await get(`https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d3000!2d121.47!3d31.23!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s${id}!2sx!5e0!3m2!1sko!2skr!4v1`, "follow");
      const m = new RegExp(`"${id}","((?:[^"\\\\]|\\\\.)*)",\\[(-?\\d+\\.\\d+),(-?\\d+\\.\\d+)\\]`, "i").exec(await limited(r, 200000));
      if (!m) return { ok: false, why: "coord" };
      const name = /\/place\/([^/@]+)/.exec(u.pathname), q = u.searchParams.get("q");
      let full = ""; try { full = JSON.parse(`"${m[1]}"`) } catch { /* 이름 없이 좌표만 쓴다 */ }
      const n = name ? decodeURIComponent(name[1].replace(/\+/g, " ")) : q || full.split(",")[0];
      return { ok: true, url: `https://www.google.com/maps/place/${encodeURIComponent(n.slice(0, 120)).replace(/%20/g, "+")}/data=!3d${m[2]}!4d${m[3]}`, addr: full.slice(0, 200) };
    }
    const r = await get(u, "manual"), to = r.headers.get("location"); await r.body?.cancel();
    if (!to) return { ok: false, why: "coord" };
    try { u = new URL(to, u) } catch { return { ok: false, why: "coord" } }
  }
  return { ok: false, why: "coord" };
}

Deno.serve(async (q) => {
  if (q.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (q.method !== "POST") return say({ ok: false, why: "method" }, 405);
  try {
    const b = JSON.parse((await q.text()).slice(0, 5000));
    if (typeof b.url !== "string" || b.url.length > 2500 || !/^[0-9a-f]{64}$/.test(b.token || "")) return say({ ok: false, why: "format" });
    const c = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/trip_plan_sync`, { method: "POST", headers: { apikey: q.headers.get("apikey") || "", "content-type": "application/json" }, body: JSON.stringify({ p_token: b.token, p_changes: [] }), signal: AbortSignal.timeout(7000) });
    if (!c.ok || !(await c.json()).ok) return say({ ok: false, why: "token" });
    return say(await expand(b.url));
  } catch { return say({ ok: false, why: "fail" }) }
});
