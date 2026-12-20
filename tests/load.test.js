// node tests/load.test.js : 100 simultaneous users against the in-process room. Prints a JSON report.
const PD = require('../public/engine.js'), assert = require('assert');
const out = {}, ms = (f) => { const a = process.hrtime.bigint(); f(); return Number(process.hrtime.bigint() - a) / 1e6; };
function room100() { const r = new PD.Room(9), b = new PD.Bots(r); b.ensure(100); return { r, b }; }

// 1. 100 answers in the same millisecond: all accepted, none scored.
{
  const { r } = room100(); r.jump('moscow'); while (r.step().kind !== 'open') r.next();
  const before = r.list().map((p) => r.total(p)).join();
  const t = ms(() => r.list().forEach((p) => r.submitAnswer(p.id, 'moscow', 'คำตอบยาวพอสำหรับ Response Wall ทดสอบหนึ่งร้อยคน')));
  assert.strictEqual(r.wallList().length, 100); assert.strictEqual(r.list().map((p) => r.total(p)).join(), before, 'answers never change scores');
  out.answers = { users: 100, submitMs: +t.toFixed(2), onWall: r.wallList().length, scoreChanged: false };
}
// 2. Last item: every non-racer presses at the same millisecond for 1 unit. One winner, losers keep their Gold.
{
  const { r } = room100(); r.jump('shop'); while (r.step().kind !== 'shopOpen') r.next();
  r.s.stock.dark_snare = 1;
  const buyers = r.list().filter((p) => p.status === 'nonracer');
  const t = ms(() => buyers.forEach((p) => r.buy(p.id, 'dark_snare')));
  r.tick(200);
  const winners = buyers.filter((p) => p.items.dark_snare);
  assert.strictEqual(winners.length, 1); assert.strictEqual(r.s.stock.dark_snare, 0);
  for (const p of buyers) if (!p.items.dark_snare) assert.strictEqual(p.gold, 100, 'loser not charged');
  out.lastItem = { buyers: buyers.length, submitMs: +t.toFixed(2), sold: winners.length, stockLeft: 0, losersCharged: 0, winnerPaid: 100 - winners[0].gold };
}
// 3. Auction: everyone bids the opening price in the same millisecond; the other group is refused. One person can win two lots.
{
  const { r } = room100(); r.jump('auction'); while (r.step().kind !== 'lot') r.next();
  let refused = 0; const t = ms(() => r.list().forEach((p) => { if (r.bid(p.id, 10).err) refused++; }));
  r.tick(200);
  const lot = r.s.lot, lead = lot.leader;
  assert.strictEqual(lot.top, 10); assert.ok(r.player(lead).status === 'racer'); assert.strictEqual(refused, 90);
  r.next(); r.bid(lead, 10); r.tick(200); r.next();
  const p = r.player(lead);
  assert.strictEqual(p.ults.length, 2, 'two wins allowed'); assert.strictEqual(p.gold, 80, 'each win paid once');
  out.auction = { bidders: 100, submitMs: +t.toFixed(2), refusedOtherGroup: refused, multiWin: p.ults.join('+'), goldLeft: p.gold };
}
// 4. Taps: 10 racers press 20 times a second for 5 seconds; server accepts at most 8 per second.
{
  const { r } = room100(); r.jump('race'); while (r.step().kind !== 'raceRun') r.next();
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
  const R = r.s.race;
  out.fullRun = { players: 100, virtualSec: Math.round(r.s.t / 1000), realMs: Math.round(t), msPerVirtualSec: +(t / ticks).toFixed(2), worlds: new Set(r.list().map((p) => p.crit[0])).size, raceSec: +((R.result[0].finishAt || R.endsAt) - R.startAt) / 1000, sold: r.s.sold.filter((x) => x.id).length + '/8' };
}
console.log(JSON.stringify(out, null, 1));
