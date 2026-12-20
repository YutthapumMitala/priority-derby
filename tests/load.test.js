// node tests/load.test.js : 100 simultaneous users against the mock server. Prints a JSON report.
const PD = require('../public/engine.js'), assert = require('assert');
const out = {}, ms = (f) => { const a = process.hrtime.bigint(); f(); return Number(process.hrtime.bigint() - a) / 1e6; };
function room100() { const r = new PD.Room(9), b = new PD.Bots(r); b.ensure(100); return { r, b }; }

// 1. 100 answers in the same millisecond: exactly 10 bonuses, fair random order inside the tie.
{
  const { r } = room100(); r.jump('moscow'); while (r.step().kind !== 'open') r.next();
  const ids = r.list().map((p) => p.id); let t;
  t = ms(() => ids.forEach((id) => r.submitAnswer(id, 'moscow', 'คำตอบยาวพอสำหรับโบนัส ทดสอบโหลดหนึ่งร้อยคน')));
  r.tick(200);
  const g = r.s.games.moscow;
  assert.strictEqual(g.bonus.length, 10); assert.strictEqual(new Set(g.bonus.map((x) => x.id)).size, 10);
  const firstTen = ids.slice(0, 10).join();
  out.answers = { users: 100, submitMs: +t.toFixed(2), bonusAwarded: g.bonus.length, tieShuffled: g.bonus.map((x) => x.id).join() !== firstTen };
}
// 2. Last item: 100 buyers press at the same millisecond for 1 unit.
{
  const { r } = room100(); r.jump('top10');
  for (const p of r.list()) if (p.status === 'nonracer') r.setSide(p.id, 'saboteur');
  r.jump('alloc');
  for (const p of r.list()) { const g = r.group(p), keys = PD.BUDGET[g].map((b) => b[0]); const b = Object.fromEntries(keys.map((k) => [k, 25])); r.allocate(p.id, b); }
  r.jump('shop'); while (r.step().kind !== 'shopOpen') r.next();
  r.s.stock.dark_snare = 1;
  const buyers = r.list().filter((p) => p.side === 'saboteur');
  const before = Object.fromEntries(buyers.map((p) => [p.id, r.wallet(p)]));
  const t = ms(() => buyers.forEach((p) => r.buy(p.id, 'dark_snare')));
  r.tick(200);
  const winners = buyers.filter((p) => p.items.dark_snare);
  assert.strictEqual(winners.length, 1); assert.strictEqual(r.s.stock.dark_snare, 0);
  for (const p of buyers) if (!p.items.dark_snare) assert.strictEqual(r.wallet(p), before[p.id], 'loser not charged');
  out.lastItem = { buyers: buyers.length, submitMs: +t.toFixed(2), sold: winners.length, stockLeft: r.s.stock.dark_snare, losersCharged: 0 };
}
// 3. Auction: everyone bids the opening price in the same millisecond; non-eligible group is refused.
{
  const { r } = room100(); r.jump('top10');
  for (const p of r.list()) if (p.status === 'nonracer') r.setSide(p.id, 'supporter');
  r.jump('alloc');
  for (const p of r.list()) { const keys = PD.BUDGET[r.group(p)].map((b) => b[0]); r.allocate(p.id, Object.fromEntries(keys.map((k, i) => [k, i === 3 ? 70 : 10]))); }
  r.jump('auction'); while (r.step().kind !== 'lot') r.next();
  let refused = 0; const t = ms(() => r.list().forEach((p) => { if (r.bid(p.id, 10).err) refused++; }));
  r.tick(200);
  const lot = r.s.lot;
  assert.strictEqual(lot.top, 10); assert.ok(r.player(lot.leader).status === 'racer'); assert.strictEqual(refused, 90);
  out.auction = { bidders: 100, submitMs: +t.toFixed(2), acceptedLeader: 1, refusedOtherGroup: refused, top: lot.top };
}
// 4. Taps: 10 racers press 20 times a second for 5 seconds; server accepts at most 8 per second.
{
  const { r, b } = room100(); r.jump('race'); while (r.step().kind !== 'raceRun') r.next();
  const ids = Object.keys(r.s.race.runners);
  const t = ms(() => { for (let i = 0; i < 100; i++) { ids.forEach((id) => r.tap(id)); r.tick(50); } });
  const acc = ids.map((id) => r.s.race.runners[id].accepted), raw = ids.map((id) => r.s.race.runners[id].taps);
  assert.ok(acc.every((a) => a <= 8 * 5 + 8));
  out.taps = { racers: ids.length, pressedEach: raw[0], acceptedMax: Math.max(...acc), capPerSec: 8, ms: +t.toFixed(2) };
}
// 5. Full 60-minute workshop with 100 players, virtual time.
{
  const { r, b } = room100(); let ticks = 0;
  const t = ms(() => { while (r.step().phase !== 'conclusion') { r.tick(1000, () => b.act()); ticks++; } });
  out.fullRun = { players: 100, virtualSec: Math.round(r.s.t / 1000), realMs: Math.round(t), msPerVirtualSec: +(t / ticks).toFixed(2), raceWinner: r.player(r.s.race.result[0].id).nick, sold: r.s.sold.filter((x) => x.id).length };
}
console.log(JSON.stringify(out, null, 1));
