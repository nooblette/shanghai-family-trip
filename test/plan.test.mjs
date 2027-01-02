// node --test test/  (일정 내용이 아닌 가상의 장소로 시험한다)
import test from 'node:test';import a from 'node:assert/strict';import { readFileSync as rd } from 'node:fs';
const P = new Function(rd(new URL('../src/plan.js', import.meta.url), 'utf8') + ';return PLAN')();
const at = (x, y = 0) => [31.2 + y / 111, 121.4 + x / 95]; // km 격자
const S = (id, x, y, t, d, o = {}) => ({ id, k: id, n: id, p: at(x, y), t, d, c: 'see', ...o });
const home = S('H', 0, 0, 0, 0), ctx = { home, wd: [6, 0, 1], leg: (x, y) => x.k === y.k ? null : P.guess(x.p, y.p) };
const days = () => [
  [S('fly0', 0, 0, 840, 60, { k: 'H', lk: 'flight', e: 's' }), S('A', 1, 0, 960, 60), S('B', 2, 0, 1050, 60), S('N', 3, 0, 1200, 40, { lo: 1080, c: 'night' })],
  [S('up', 0, 0, 510, 30, { k: 'H', e: 's' }), S('C', 2, 2, 570, 60), S('D', 4, 2, 660, 60), S('E', 6, 2, 750, 60), S('F', 6, 4, 840, 60)],
  [S('out', 0, 0, 450, 30, { k: 'H', e: 's' }), S('air', 35, 0, 570, 0, { lk: 'air', e: 'e', by: 620 }), S('fly', 35, 0, 740, 0, { k: 'air', lk: 'flight', e: 'e' })]];
const ids = l => l.map(s => s.id).join(), get = (r, id) => r.days.flat().find(s => s.id === id);
const sane = r => r.days.forEach((l, d) => { const c = P.schedule(l, ctx, ctx.wd[d]); c.list.forEach((s, i) => a.equal(s.t, l[i].t, '저장한 시각과 다시 계산한 시각이 같아야 한다 ' + s.id)) });

test('원래 일정에는 경고가 없다', () => days().forEach((l, d) => a.deepEqual(P.schedule(l, ctx, ctx.wd[d]).issues, [])));
test('추가: 자동은 가까운 곳에 넣고 겹칠 때만 민다', () => {
  const r = P.change(days(), { do: 'add', stop: S('X', 5, 2.2, 0, 30) }, ctx); a.equal(r.block, ''); a.deepEqual(r.touched, [1]); a.equal(ids(r.days[1]), 'up,C,D,X,E,F'); a.equal(get(r, 'C').t, 570); a.ok(get(r, 'E').t > 750); sane(r)
});
test('추가: 비는 시간이 있으면 뒤 시각을 그대로 둔다', () => { const d = days(); d[1][4].t = 1000; const r = P.change(d, { do: 'add', stop: S('X', 6, 3, 0, 30), day: 1, at: 4 }, ctx); a.equal(get(r, 'F').t, 1000) });
test('추가: 날짜와 위치를 고르면 그대로 둔다', () => { const r = P.change(days(), { do: 'add', stop: S('X', 1.5, 0, 0, 30), day: 0, at: 2 }, ctx); a.equal(ids(r.days[0]), 'fly0,A,X,B,N'); sane(r) });
test('추가: 도착 항공편보다 앞이나 출발 항공편 뒤에는 못 넣는다', () => { a.ok(P.change(days(), { do: 'add', stop: S('X', 1, 1, 0, 30), day: 0, at: 0 }, ctx).block); a.ok(P.change(days(), { do: 'add', stop: S('X', 1, 1, 0, 30), day: 2, at: 3 }, ctx).block) });
test('삭제: 뒤 일정을 당기되 밤 일정은 당기지 않는다', () => { const r = P.change(days(), { do: 'del', id: 'D' }, ctx); a.ok(get(r, 'E').t < 750); a.ok(get(r, 'E').t >= 630); sane(r); const q = P.change(days(), { do: 'del', id: 'B' }, ctx); a.ok(get(q, 'N').t >= 1080); sane(q) });
test('교체: 자리와 시각은 두고 이동만 다시 계산한다', () => { const r = P.change(days(), { do: 'edit', id: 'D', patch: { k: 'Z', n: 'Z', p: at(4, 2.5) } }, ctx); a.equal(get(r, 'D').n, 'Z'); a.equal(get(r, 'D').t, 660); a.equal(ids(r.days[1]), 'up,C,D,E,F'); sane(r) });
test('날짜 이동: 두 날짜를 모두 계산한다', () => { const r = P.change(days(), { do: 'edit', id: 'D', patch: {}, day: 0 }, ctx); a.deepEqual(r.touched, [0, 1]); a.ok(r.days[0].some(s => s.id === 'D')); a.ok(!r.days[1].some(s => s.id === 'D')); a.ok(r.view[0] && r.view[1]); sane(r) });
test('순서, 시작 시각, 체류시간 변경', () => {
  const o = P.change(days(), { do: 'edit', id: 'D', patch: {}, day: 1, at: 3 }, ctx); a.equal(ids(o.days[1]), 'up,C,E,D,F'); sane(o);
  const t = P.change(days(), { do: 'edit', id: 'D', patch: { t: 690 } }, ctx); a.equal(get(t, 'D').t, 690); a.ok(get(t, 'E').t > 750);
  const s = P.change(days(), { do: 'edit', id: 'D', patch: { d: 20 } }, ctx); a.equal(get(s, 'E').t, 750);
  const e = P.change(days(), { do: 'edit', id: 'D', patch: { t: 600 } }, ctx); a.ok(get(e, 'D').t > 600); a.ok(e.view[1].after.issues.some(i => i.code === 'ask'))
});
test('예약 완료: 시각을 지키려고 순서를 바꾼다', () => { const d = [[], [S('up', 0, 0, 510, 30, { k: 'H', e: 's' }), S('C', 1.5, 0, 570, 60), S('D', 3, 0, 660, 60), S('R', 4.5, 0, 750, 60, { res: 'done' })], []]; const r = P.change(d, { do: 'add', stop: S('X', 3, .5, 0, 90), day: 1 }, ctx); a.equal(get(r, 'R').t, 750); a.equal(r.block, ''); a.deepEqual(r.moves, []); sane(r) });
test('예약 완료: 순서로 안 되면 체류시간을 줄인다', () => { const d = [[], [S('up', 0, 0, 510, 30, { k: 'H', e: 's' }), S('C', 1.5, 0, 570, 60), S('R', 3, 0, 660, 60, { res: 'done' })], []]; const r = P.change(d, { do: 'edit', id: 'C', patch: { d: 120 }, day: 1, at: 1 }, ctx); a.equal(get(r, 'R').t, 660); a.ok(get(r, 'C').d < 120 && get(r, 'C').d >= 70); a.match(r.notes.join(), /체류시간을 줄였습니다/); sane(r) });
test('예약 완료: 지킬 수 없으면 가능한 시각을 제안한다', () => { const d = [[], [S('up', 0, 0, 510, 30, { k: 'H', e: 's' }), S('R', 2, 0, 570, 60, { res: 'done', tel: '000' })], []]; const r = P.change(d, { do: 'edit', id: 'up', patch: { t: 600 } }, ctx); a.equal(r.moves.length, 1); const m = r.moves[0]; a.equal(m.from, 570); a.ok(m.to >= 630); a.equal(m.tel, '000'); a.equal(get(r, 'R').res, 'plan'); a.equal(get(r, 'R').was, 570); sane(r) });
test('항공편: 맞출 수 없으면 막고 뺄 곳을 알린다', () => { const r = P.change(days(), { do: 'add', stop: S('X', 3, 3, 0, 90), day: 2 }, ctx); a.match(r.block, /항공편/); a.match(r.block, /X/); a.equal(get(r, 'fly').t, 740) });
test('자동 추가는 항공편이 있는 날을 피한다', () => { const r = P.change(days(), { do: 'add', stop: S('X', 20, 0, 0, 60) }, ctx); a.notEqual(r.picked.d, 2); a.equal(r.block, '') });
test('휴무일과 영업시간', () => {
  a.ok(P.change(days(), { do: 'add', stop: S('X', 3, 2, 0, 30, { off: [0] }), day: 1 }, ctx).view[1].after.issues.some(i => i.code === 'closed'));
  a.notEqual(P.change(days(), { do: 'add', stop: S('X', 3, 2, 0, 30, { off: [0] }) }, ctx).picked.d, 1);
  const r = P.change(days(), { do: 'add', stop: S('X', 2, 2.2, 0, 30, { hrs: [[660, 1200]] }), day: 1 }, ctx), x = get(r, 'X'); a.ok(x.t >= 660 && x.t + 30 <= 1200); a.deepEqual(r.view[1].after.issues, []);
  a.ok(P.schedule([S('X', 0, 0, 980, 60, { hrs: [[540, 1100, 960]] })], ctx, 0).issues.some(i => i.code === 'hours'), '입장 마감');
  a.deepEqual(P.schedule([S('X', 0, 0, 690, 60, { hrs: [[540, 690], [810, 1020]] })], ctx, 0).issues.map(i => i.code), ['hours'], '90분 넘게 기다리지 않는다')
});
test('식사는 식사 시간대에 넣는다', () => { const r = P.change(days(), { do: 'add', stop: S('M', 5, 2.2, 0, 60, { c: 'meal' }), day: 1 }, ctx), m = get(r, 'M'); a.ok([[420, 630], [660, 870], [1020, 1320]].some(([x, y]) => m.t >= x && m.t <= y)) });
test('먼저 와야 할 장소의 순서를 지킨다', () => { const d = days(); d[1][3].af = 'C'; a.ok(P.change(d, { do: 'edit', id: 'E', patch: {}, day: 1, at: 1 }, ctx).block) });
test('조금 줄어드는 정도로는 순서를 바꾸지 않는다', () => { const r = P.change(days(), { do: 'edit', id: 'C', patch: { d: 65 } }, ctx); a.equal(ids(r.days[1]), 'up,C,D,E,F'); a.deepEqual(r.notes, []) });
test('교체로 크게 돌아가게 되면 순서를 다시 짠다', () => { const d = [[], [S('up', 0, 0, 510, 30, { k: 'H', e: 's' }), S('C', 20, 0, 600, 45), S('D', 20, 1, 665, 45), S('E', 20, 2.5, 730, 45)], []]; const r = P.change(d, { do: 'edit', id: 'D', patch: { k: 'Z', n: 'Z', p: at(1, 1) } }, ctx); a.ok(['up,D,C,E', 'up,C,E,D', 'up,E,C,D', 'up,D,E,C'].includes(ids(r.days[1])), ids(r.days[1])); a.match(r.notes.join(), /순서를 다시/); sane(r) });
test('원본을 바꾸지 않아 되돌릴 수 있다', () => { const d = days(), c = JSON.stringify(d); P.change(d, { do: 'del', id: 'D' }, ctx); P.change(d, { do: 'add', stop: S('X', 5, 2, 0, 30) }, ctx); P.change(d, { do: 'edit', id: 'D', patch: { t: 700 }, day: 0 }, ctx); a.equal(JSON.stringify(d), c) });
test('지도 주소', () => {
  const L = P.parseLink, near = (r, p) => a.ok(r.p && P.dist(r.p, p) < 5, JSON.stringify(r));
  near(L('https://www.google.com/maps/place/Some+Place/@31.20,121.43,17z/data=!3m1!4b1!4m6!3m5!1s0x1:0x2!8m2!3d31.20448!4d121.438326!16s'), [31.20448, 121.438326]);
  a.equal(L('https://www.google.co.kr/maps/place/Some+Place/@31.2,121.4,17z').rough, true); near(L('https://maps.google.com/?q=31.2,121.4001'), [31.2, 121.4001]);
  const s = L('장소 공유 https://www.amap.com/?p=B0,31.2277,121.4925,%E5%90%8D,addr'); near(s, [31.2277, 121.4925]); a.equal(s.name, '名'); a.equal(s.addr, 'addr');
  near(L('https://uri.amap.com/marker?position=121.49,31.22&name=x'), [31.22, 121.49]); near(L('https://ditu.amap.com/ssr/dir?dlat=31.2&dlon=121.5&dname=y'), [31.2, 121.5]);
  for (const u of ['https://maps.app.goo.gl/abc', 'https://surl.amap.com/abc', 'https://www.google.com/maps/place/X/data=!4m2!3m1!1s0xab:0xcd', 'https://maps.google.com/?q=X&ftid=0xa:0xb']) a.equal(L(u).why, 'short', u);
  a.equal(L('https://www.amap.com/place/B001').why, 'coord'); a.equal(L('https://evil.example/maps?q=31.2,121.4').why, 'host'); a.equal(L('https://google.com.evil.example/maps?q=31.2,121.4').why, 'host'); a.equal(L('javascript:alert(1)').why, 'none'); a.equal(L('').why, 'none')
});
test('좌표 변환과 이상한 경로 거르기', () => {
  const w = [31.2, 121.45], g = P.toGcj(w); a.ok(P.dist(w, g) > 300 && P.dist(w, g) < 700); a.ok(P.dist(P.toWgs(g), w) < .5);
  const x = [31.2, 121.4], y = [31.2, 121.40282]; a.equal(P.sane(x, y, 1900, 'foot'), false); a.equal(P.sane(x, y, 400, 'foot'), true); a.deepEqual(P.fare(3800, 16), [16, 22]); a.deepEqual(P.fare(48700, 69), [183, 206])
});
test('자동 추가는 공항 도착을 늦추지 않는 날을 먼저 고른다', () => { const d = days(); d[2][1].by = 700; const r = P.change(d, { do: 'add', stop: S('X', 1, 0, 0, 30, { k: 'X' }) }, ctx); a.notEqual(r.picked.d, 2) });
test('예약 완료: 순서를 바꾸면 너무 늦게 끝날 때는 체류시간을 줄인다', () => { const d = [[], [S('up', 0, 0, 840, 30, { k: 'H', e: 's' }), S('C', 1.5, 0, 900, 60), S('R', 3, 0, 1200, 60, { res: 'done' })], []]; const r = P.change(d, { do: 'edit', id: 'C', patch: { d: 360 } }, ctx); a.equal(ids(r.days[1]), 'up,C,R'); a.equal(get(r, 'R').t, 1200); a.ok(get(r, 'C').d < 360); a.match(r.notes.join(), /체류시간/); sane(r) });
