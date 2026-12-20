// node tests/engine.test.js : rule checks + one full simulated workshop with 100 players.
const PD = require('../public/engine.js'), assert = require('assert');
const fails = PD.selfTest().filter((x) => !x.pass);
assert.deepStrictEqual(fails, [], JSON.stringify(fails));

const room = new PD.Room(42), bots = new PD.Bots(room);
const me = room.join('ไข่ตุ๋น', 'สัตวแพทย์').id;
room.setCriteria(me, ['bv', 'un', 'tu']); room.setAvatar(me, { hair: 1, silk: 2, acc: 0 });
bots.ensure(100);
assert.strictEqual(room.list().length, 100);
const run = (sec) => room.tick(sec * 1000, () => bots.act());
const go = (phase) => { while (room.step().phase !== phase) run(1); };

// Role is stored apart from nickname and enters the open question.
assert.strictEqual(room.player(me).role, 'สัตวแพทย์');
go('moscow'); while (room.step().kind !== 'task') run(1);
assert.ok(room.setCriteria(me, ['ce', 'tr', 'dp']).err, 'criteria locked once games start');
assert.ok(room.submitTask(me, 'moscow', { m1: 'M', m2: 'M', m3: 'M', m4: 'C' }).err, 'gate overflow rejected');
assert.ok(room.submitTask(me, 'moscow', { m1: 'M', m2: 'M', m3: 'S', m4: 'C' }).ok);
while (room.step().kind !== 'rank') run(1);
assert.ok(room.submitRank(me, 'moscow', ['m2', 'm1', 'm3']).ok);
while (room.step().kind !== 'open') run(1);
assert.ok(room.submitAnswer(me, 'moscow', 'สั้น').err, 'short answer rejected');
assert.ok(room.submitAnswer(me, 'moscow', 'ยืนยันตัวตนต้องมีก่อน เพราะไม่มีแล้วแข่งไม่ได้เลย').ok);
while (room.step().kind !== 'reveal') run(1);
const g = room.player(me).games.moscow;
assert.strictEqual(g.tech, 2); assert.strictEqual(g.crit, 8);
assert.ok(room.s.games.moscow.bonus.length <= 10, 'max 10 bonus');
assert.ok(g.bonus === 0.5, 'early valid answer earns bonus');

go('top10');
assert.strictEqual(room.s.top10.length, 10);
const rk = room.ranked();
for (let i = 1; i < rk.length; i++) assert.ok(room.total(rk[i - 1]) >= room.total(rk[i]), 'ranked by learning + bonus');
const learnBefore = Object.fromEntries(room.list().map((p) => [p.id, room.learning(p)]));

go('alloc');
assert.ok(room.s.global && PD.CRIT.includes(room.s.global.top));
const non = room.list().find((p) => p.status === 'nonracer' && p.bot);
assert.ok(room.setSide(non.id, 'saboteur').err || non.side, 'side locks after choice');
go('shop'); while (room.step().kind !== 'shopOpen') run(1);
const racer = room.player(room.s.top10[0]);
if (racer.budget) { const r = room.buy(racer.id, 'banana_peel'); assert.ok(r.err, 'racer cannot enter saboteur shop'); }
go('auction');
go('race'); while (room.step().kind !== 'raceRun') run(1);
{ // CHAOS SHUFFLE: only swaps places, once per owner, locked in the last 10 seconds
  const R0 = room.s.race, a = room.player(room.s.top10[1]), b = room.list().find((p) => p.status === 'nonracer');
  a.shuffle = true; a.shuffleUsed = false; b.shuffle = true; b.shuffleUsed = false;
  run(3); const dists = () => Object.values(R0.runners).map((r) => r.dist).sort((x, y) => x - y).join();
  const before = dists();
  assert.ok(room.useItem(a.id, 'shuffle').ok, 'shuffle works');
  assert.strictEqual(dists(), before, 'shuffle only swaps positions');
  assert.ok(room.useItem(a.id, 'shuffle').err, 'shuffle only once');
  while (room.step().kind === 'raceRun' && R0.endsAt - room.s.t > 9000) run(1);
  if (room.step().kind === 'raceRun') assert.ok(room.useItem(b.id, 'shuffle').err, 'shuffle locked in last 10 s');
}
while (room.step().kind === 'raceRun') run(1);
const R = room.s.race; assert.ok(R.done && R.result.length === 10);
go('conclusion');

for (const p of room.list()) assert.strictEqual(room.learning(p), learnBefore[p.id], 'gold and race never change learning score');
for (const p of room.list()) if (p.budget) assert.ok(room.wallet(p) >= 0, 'no negative wallet');
for (const [k, v] of Object.entries(room.s.stock)) assert.ok(v >= 0, 'stock not negative ' + k);
const won = room.s.sold.filter((x) => x.id && x.lot !== 'shuffle'); assert.strictEqual(new Set(won.map((x) => x.id)).size, won.length, 'one ultimate per person');
for (const x of room.s.sold.filter((y) => y.id)) { const p = room.player(x.id), u = PD.ULTS[x.lot]; assert.ok(u.phase === 1 ? p.status === 'racer' : u.phase === 2 ? p.status === 'nonracer' : !!p.status, 'auction group respected'); }
console.log('engine tests passed ·', room.s.sold.map((x) => x.lot + '=' + (x.id ? room.player(x.id).nick + ' ' + x.price : '-')).join(' · '), '· winner', room.player(R.result[0].id).nick);
