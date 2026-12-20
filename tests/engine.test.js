// node tests/engine.test.js : rule checks + one full simulated workshop with 100 players.
const PD = require('../public/engine.js'), assert = require('assert');
const fails = PD.selfTest().filter((x) => !x.pass);
assert.deepStrictEqual(fails, [], JSON.stringify(fails));

const room = new PD.Room(42), bots = new PD.Bots(room);
const me = room.join('ไข่ตุ๋น', 'สัตวแพทย์').id, other = room.join('ส้ม', 'นักศึกษา').id;
room.setCriteria(me, ['bv', 'un', 'tu']); room.setCriteria(other, ['tu', 'ce', 'dp']); room.setAvatar(me, { hair: 1, silk: 2, acc: 0 });
bots.ensure(100);
assert.strictEqual(room.list().length, 100);
assert.ok(room.join('เกิน', 'คนที่ 101').full, 'room full at 100');
assert.strictEqual(room.list().length, 100, 'never more than 100');
const run = (sec) => room.tick(sec * 1000, () => bots.act());
const go = (phase) => { while (room.step().phase !== phase) run(1); };
const until = (kind) => { while (room.step().kind !== kind) run(1); };

// Primary criterion picks the world: different players get different scenario packs.
assert.strictEqual(room.pack(room.player(me), 'moscow').world, 'bv');
assert.strictEqual(room.pack(room.player(other), 'moscow').world, 'tu');
assert.notStrictEqual(room.pack(room.player(me), 'moscow').cards[0].id, room.pack(room.player(other), 'moscow').cards[0].id);
go('moscow'); until('task');
assert.ok(room.s.global && PD.CRIT.includes(room.s.global.top), 'global world set when games start');
assert.ok(room.setCriteria(me, ['ce', 'tr', 'dp']).err, 'criteria locked once games start');
assert.ok(room.submitTask(me, 'moscow', { 'bv-m1': 'M', 'bv-m2': 'M', 'bv-m3': 'M', 'bv-m4': 'W' }).err, 'MUST shelf cap enforced');
assert.ok(room.submitTask(me, 'moscow', { 'tu-m1': 'M', 'tu-m2': 'S', 'tu-m3': 'C', 'tu-m4': 'W' }).err, 'another world\'s cards rejected');
assert.ok(room.submitTask(me, 'moscow', { 'bv-m1': 'M', 'bv-m2': 'M', 'bv-m3': 'S', 'bv-m4': 'W' }).ok);
until('rank');
const w = { bv: 3, un: 2, tu: 1 }, fit = (c) => Object.keys(w).reduce((s, k) => s + w[k] * c.fit[k], 0);
const best = room.pack(room.player(me), 'moscow').cards.slice().sort((a, b) => fit(b) - fit(a)).map((c) => c.id).slice(0, 3);
assert.ok(room.submitRank(me, 'moscow', best).ok);
until('open');
assert.ok(room.submitAnswer(me, 'moscow', 'สั้น').err, 'short answer rejected');
assert.ok(room.submitAnswer(me, 'moscow', 'ระบบรับเงินต้องมีก่อน เพราะไม่มีแล้วขายไม่ได้เลย').ok);
assert.ok(room.submitAnswer(me, 'moscow', 'ส่งซ้ำอีกครั้งเพื่อดูว่าโดนปฏิเสธไหมนะ').err, 'one answer per game');
until('reveal');
const g = room.player(me).games.moscow;
assert.strictEqual(g.tech, 2); assert.strictEqual(g.crit, 8); assert.strictEqual(g.world, 'bv');
assert.ok(room.wallList().some((x) => x.id === me), 'answer on the wall');
assert.strictEqual(room.total(room.player(me)), 10, 'open answers never add points');

// EVC: best + defer, 1 point each
go('evc'); until('task');
const evc = room.pack(room.player(me), 'evc'), k = PD.evcKey(evc.cards);
assert.ok(room.submitTask(me, 'evc', { best: k.best, defer: k.best }).err, 'best and defer must differ');
assert.ok(room.submitTask(me, 'evc', { best: k.best, defer: k.defer }).ok);
until('reveal'); assert.strictEqual(room.player(me).games.evc.tech, 2);

go('top10');
assert.strictEqual(room.s.top10.length, 10);
const rk = room.ranked();
for (let i = 1; i < rk.length; i++) assert.ok(room.total(rk[i - 1]) >= room.total(rk[i]), 'ranked by learning score');
const learnBefore = Object.fromEntries(room.list().map((p) => [p.id, room.learning(p)]));
assert.ok(room.list().every((p) => p.gold === 100), 'everyone starts the shop with 100 Gold');

go('shop'); until('shopOpen');
const racer = room.player(room.s.top10[0]), non = room.list().find((p) => p.status === 'nonracer');
assert.ok(room.buy(racer.id, 'banana_peel').err, 'racer cannot use the non-racer shop');
assert.ok(room.buy(non.id, 'speed_boost').err, 'non-racer cannot use the racer shop');
go('auction'); until('lot');
assert.ok(room.bid(non.id, 10).err, 'non-racer refused in racer auction');
go('race'); until('raceRun');
{ // CHAOS COMMAND: only swaps places, once per owner, locked in the last 10 seconds
  const R0 = room.s.race, a = room.list().find((p) => p.status === 'nonracer' && p.id !== non.id), b = non;
  a.ults.push('shuffle'); delete a.ultUsed.shuffle; b.ults.push('shuffle'); delete b.ultUsed.shuffle;
  run(3); const dists = () => Object.values(R0.runners).map((r) => r.dist).sort((x, y) => x - y).join();
  const before = dists();
  assert.ok(room.useItem(a.id, 'ult:shuffle').ok, 'chaos command works');
  assert.strictEqual(dists(), before, 'chaos command only swaps positions');
  assert.ok(room.useItem(a.id, 'ult:shuffle').err, 'chaos command only once');
  while (room.step().kind === 'raceRun' && R0.endsAt - room.s.t > 9000) run(1);
  if (room.step().kind === 'raceRun') assert.ok(room.useItem(b.id, 'ult:shuffle').err, 'chaos command locked in last 10 s');
}
while (room.step().kind === 'raceRun') run(1);
const R = room.s.race; assert.ok(R.done && R.result.length === 10);
go('conclusion');

for (const p of room.list()) assert.strictEqual(room.learning(p), learnBefore[p.id], 'gold and race never change learning score');
for (const p of room.list()) assert.ok(p.gold >= 0, 'no negative Gold');
for (const [k2, v] of Object.entries(room.s.stock)) assert.ok(v >= 0, 'stock not negative ' + k2);
for (const x of room.s.sold.filter((y) => y.id)) { const p = room.player(x.id), u = PD.ULTS[x.lot]; assert.ok(u.phase === 1 ? p.status === 'racer' : p.status === 'nonracer', 'auction group respected'); }
assert.strictEqual(room.s.sold.length, 8, '5 racer lots + 3 supporter lots');
for (const p of room.list()) { const spentAuction = room.s.sold.filter((x) => x.id === p.id).reduce((s, x) => s + x.price, 0), spentShop = Object.entries(p.items).reduce((s, [k3, n]) => s + PD.ITEMS[k3].price * n, 0); assert.strictEqual(p.gold, 100 - spentAuction - spentShop, 'Gold spent exactly once for ' + p.nick); }
console.log('engine tests passed ·', room.s.sold.map((x) => x.lot + '=' + (x.id ? room.player(x.id).nick + ' ' + x.price : '-')).join(' · '), '· winner', room.player(R.result[0].id).nick);
