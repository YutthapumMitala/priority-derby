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
const run = (sec) => { if (room.step().kind === 'talk') room.next(); room.tick(sec * 1000, () => bots.act()); }; // talk steps wait for the Host
const go = (phase) => { while (room.step().phase !== phase) run(1); };
const until = (kind) => { while (room.step().kind !== kind) run(1); };

// One story set for the whole room: every player gets the same cards. The Host can change it only before the games.
assert.strictEqual(room.pack(room.player(me), 'moscow').cards[0].id, room.pack(room.player(other), 'moscow').cards[0].id);
assert.ok(room.setSet('tu').ok); assert.strictEqual(room.pack(null, 'moscow').world, 'tu'); assert.ok(room.setSet('bv').ok);
assert.strictEqual(room.step().kind, 'join');
while (room.step().kind !== 'talk') room.next();
assert.strictEqual(room.step().slot, 'criteria', 'teacher explains before criteria');
room.tick(600000); assert.strictEqual(room.step().kind, 'talk', 'talk step waits for the Host');
assert.ok(room.setTalk('criteria', { deck: 'd1', from: 3, to: 1 }).err, 'from must not pass to');
assert.ok(room.setTalk('moscow', { deck: 'd1', from: 2, to: 4 }).ok);
go('moscow'); assert.strictEqual(room.step().kind, 'talk'); assert.deepStrictEqual([room.s.slide.idx, room.s.slide.on], [2, true], 'talk step shows its pages');
until('task'); assert.strictEqual(room.s.slide.on, false, 'slides off after the talk');
assert.ok(room.setSet('tu').err, 'story set locked once games start');
assert.ok(room.setCriteria(me, ['ce', 'tr', 'dp']).err, 'criteria locked once games start');
assert.ok(room.submitTask(me, 'moscow', { 'bv-m1': 'M', 'bv-m2': 'M', 'bv-m3': 'M', 'bv-m4': 'W' }).err, 'MUST shelf cap enforced');
assert.ok(room.submitTask(me, 'moscow', { 'tu-m1': 'M', 'tu-m2': 'S', 'tu-m3': 'C', 'tu-m4': 'W' }).err, 'cards of another set rejected');
assert.ok(room.submitTask(me, 'moscow', { 'bv-m1': 'M', 'bv-m2': 'M', 'bv-m3': 'S', 'bv-m4': 'W' }).ok);
const w = { bv: 3, un: 2, tu: 1 }, fit = (c) => Object.keys(w).reduce((s, k) => s + w[k] * c.fit[k], 0);
const best = room.pack(room.player(me), 'moscow').cards.slice().sort((a, b) => fit(b) - fit(a))[0].id;
assert.ok(room.submitPick(me, 'moscow', 'nope').err, 'star card must be one of the 4');
assert.ok(room.submitPick(me, 'moscow', best).ok);
assert.ok(!PD.STEPS.some((x) => ['open', 'rank', 'wall'].includes(x.kind)), 'no open answers, no ranking step, no wall');
until('reveal');
const g = room.player(me).games.moscow;
assert.strictEqual(g.tech, 4); assert.strictEqual(g.crit, 6);
assert.strictEqual(room.total(room.player(me)), 10);
assert.strictEqual(room.player(me).coins, 10, 'coins = this game\'s score');

// Black market: +1 self, shield, sabotage one of the 3 nearest
until('market');
const meP = room.player(me), tg = room.marketTargets(meP);
assert.strictEqual(tg.length, 3);
const far = room.ranked().find((p) => p !== meP && !tg.includes(p));
assert.ok(room.marketBuy(me, 'hit', far.id).err, 'only the 3 nearest can be sabotaged');
assert.ok(room.marketBuy(me, 'plus').ok); assert.strictEqual(room.total(meP), 11);
const victim = tg[0], vBefore = room.total(victim); victim.guard = 0;
assert.ok(room.marketBuy(me, 'hit', victim.id).ok); assert.strictEqual(room.total(victim), Math.max(0, vBefore - 1));
const v2 = room.marketTargets(meP)[0]; v2.guard = 1; const vb2 = room.total(v2); // ranks move after every buy, so take a fresh target
assert.ok(room.marketBuy(me, 'hit', v2.id).blocked, 'shield blocks a sabotage'); assert.strictEqual(room.total(v2), vb2); assert.strictEqual(v2.guard, 0);
assert.ok(room.marketBuy(me, 'hit', room.marketTargets(meP)[0].id).err, 'max 2 sabotages per round');
assert.strictEqual(meP.coins, 10 - 3 - 3 - 3);
assert.ok(room.marketBuy(me, 'plus').err, 'not enough coins');
meP.coins = 20; const tg3 = room.marketTargets(meP); tg3.forEach((t) => { t.guard = 0; }); tg3[1].guard = 1;
const before3 = tg3.map((t) => room.total(t)), b0 = meP.bonus;
const bomb = room.marketBuy(me, 'bomb'); assert.ok(bomb.ok && bomb.blocked === 1 && bomb.hits === 2, 'bomb hits all 3, a shield still blocks');
assert.deepStrictEqual(tg3.map((t) => room.total(t)), before3.map((v, i) => i === 1 ? v : Math.max(0, v - 1)));
const sv = room.marketTargets(meP)[0]; sv.guard = 0; const svB = room.total(sv);
assert.ok(room.marketBuy(me, 'steal', sv.id).ok); assert.strictEqual(meP.bonus, b0 + 1, 'steal gives you the point'); assert.strictEqual(room.total(sv), Math.max(0, svB - 1));
const dv = room.marketTargets(meP)[0]; dv.guard = 0; dv.coins = 5;
assert.ok(room.marketBuy(me, 'drain', dv.id).ok); assert.strictEqual(dv.coins, 2, 'drain takes 3 coins');

// Kano: two sliders per card, judged on the class the standard table gives
go('kano'); until('task');
const kano = room.pack(room.player(me), 'kano'), kk = PD.answerKey(kano);
assert.ok(room.submitTask(me, 'kano', Object.fromEntries(kano.cards.map((c) => [c.id, 'A']))).err, 'class letters refused, two slider answers needed');
const kanoHalf = Object.fromEntries(kano.cards.map((c, i) => [c.id, i < 2 ? c.iv : (PD.kanoClass(c.iv) === 'I' ? ['like', 'neutral'] : ['neutral', 'neutral'])]));
assert.ok(room.submitTask(me, 'kano', kanoHalf).ok);
until('reveal');
{ // no wrong answers in Kano: right class = 1, the rest 0.1-0.9 by distance between the sliders
  const ch = PD.techniqueChecks(kano, kanoHalf), A5 = ['like', 'expect', 'neutral', 'live', 'dislike'];
  assert.deepStrictEqual(ch.slice(0, 2).map((x) => x.pts), [1, 1]);
  assert.ok(ch.every((x) => x.ok && x.pts >= 0.1 && x.pts <= 1) && ch[2].pts < 1 && ch[3].pts < 1);
  assert.strictEqual(room.player(me).games.kano.tech, Math.round(ch.reduce((s, x) => s + x.pts, 0) * 10) / 10);
  const c = kano.cards.find((x) => PD.kanoClass(x.iv) === 'M'), one = (v) => PD.techniqueChecks(kano, { [c.id]: v }).find((x) => x.id === c.id).pts;
  const near = [c.iv[0], A5[A5.indexOf(c.iv[1]) - 1]], far = ['like', 'like'];
  assert.strictEqual(one(near), 0.9, 'one step off = 0.9'); assert.ok(one(far) < one(near), 'further = less');
  assert.strictEqual(PD.techniqueScore(kano, null), 0, 'no answer = 0');
}
// EVC: every card in a bin (คุ้มมาก / พอได้ / ควรรอ), 0.5 each
go('evc'); until('task');
const evc = room.pack(room.player(me), 'evc'), k = PD.answerKey(evc);
assert.deepStrictEqual(Object.values(k).sort().join(''), 'BDOO', 'one best, one defer, two okay');
assert.ok(room.submitTask(me, 'evc', { [evc.cards[0].id]: 'B' }).err, 'every card needs a bin');
assert.ok(room.submitTask(me, 'evc', k).ok);
until('reveal'); assert.strictEqual(room.player(me).games.evc.tech, 4);

go('top10');
assert.strictEqual(room.s.top10.length, 10);
const rk = room.ranked();
for (let i = 1; i < rk.length; i++) assert.ok(room.total(rk[i - 1]) >= room.total(rk[i]), 'ranked by total score');
const learnBefore = Object.fromEntries(room.list().map((p) => [p.id, room.total(p)]));
assert.ok(room.list().every((p) => p.gold === 100), 'everyone starts the shop with 100 Gold');

go('shop'); until('shopOpen');
const racer = room.player(room.s.top10[0]), non = room.list().find((p) => p.status === 'nonracer');
assert.ok(room.buy(racer.id, 'banana_peel').err, 'racer cannot use the non-racer shop');
assert.ok(room.buy(non.id, 'speed_boost').err, 'non-racer cannot use the racer shop');
{ // racer passives: no limit per person and no spending cap, only the shared stock runs out
  const sum = () => PD.ITEMS.speed_boost.stock - room.s.stock.speed_boost, had = racer.items.speed_boost || 0, sold0 = sum(), gold0 = racer.gold;
  for (let i = 0; i < 20; i++) room.buy(racer.id, 'speed_boost');
  room.tick(200);
  assert.strictEqual(room.s.stock.speed_boost, 0, 'stock runs out'); assert.strictEqual(racer.items.speed_boost - had, PD.ITEMS.speed_boost.stock - sold0, 'one racer may take all that is left');
  assert.strictEqual(gold0 - racer.gold, (racer.items.speed_boost - had) * PD.ITEMS.speed_boost.price, 'paid only for what was in stock');
  const rich = room.player(room.s.top10[1]), start = rich.gold; for (const [k9, n9] of [['start_dash', 10], ['tap_power', 10], ['final_kick', 10], ['stamina_boost', 10], ['horse_shield', 1], ['acceleration', 2]]) for (let i = 0; i < n9; i++) room.buy(rich.id, k9);
  room.tick(200); assert.ok(start - rich.gold > 40, 'more than the old 40 Gold cap can be spent'); assert.ok(rich.gold >= 0);
}
{ // hold: the countdown stands still while buying goes on; pause freezes everything
  const left = room.stepLeft(); room.s.hold = true; non.gold = 100; delete non.items.banana_peel;
  room.buy(non.id, 'banana_peel'); room.tick(120000);
  assert.strictEqual(room.stepLeft(), left, 'time left did not move'); assert.strictEqual(room.step().kind, 'shopOpen'); assert.strictEqual(non.items.banana_peel, 1, 'the shop still sells');
  non.gold = 100 - Object.entries(non.items).reduce((s, [k9, n9]) => s + PD.ITEMS[k9].price * n9, 0);
  room.s.hold = false; room.tick(1000); assert.strictEqual(room.stepLeft(), left - 1000, 'counts down again');
  room.s.paused = true; room.tick(5000); assert.strictEqual(room.stepLeft(), left - 1000); room.s.paused = false;
}
go('auction'); until('lot');
assert.ok(room.bid(non.id, 10).err, 'non-racer refused in racer auction');
{ // hold during a lot: bids still land, the lot does not close, and the next lot counts down again
  const left = room.stepLeft(), id = room.s.lot.lot; room.s.hold = true; const r9 = room.player(room.s.top10.find((x) => room.player(x).gold >= 10));
  if (!room.s.lot.top) assert.ok(room.bid(r9.id, 10).ok);
  room.tick(90000); assert.strictEqual(room.s.lot.lot, id); assert.strictEqual(room.stepLeft(), left); assert.ok(room.s.lot.top >= 10, 'bid accepted while held');
  room.next(); assert.strictEqual(room.s.hold, false, 'a hold ends with its step');
}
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
{ // passives: start dash puts a racer ahead at the gate, iron will softens a debuff
  const R0 = room.s.race;
  for (const r of Object.values(R0.runners)) assert.ok(r.dist >= 0 && r.tapMul >= 1);
  const t = Object.values(R0.runners)[0]; t.resist = 30; t.immuneUntil = 0; t.shields = 0;
  room.applyFx(t.id, { debuff: 1, dur: 2 }, non.id, 'test'); assert.strictEqual(t.effects[t.effects.length - 1].pct, 0.7, 'iron will 30% softens 1% to 0.7%');
  const t2 = Object.values(R0.runners)[1], m0 = room.raceMult(t2, room.s.t); t2.immuneUntil = 0; t2.shields = 1;
  assert.strictEqual(room.applyFx(t2.id, room.ultFx('jitter'), non.id, 'JITTER RUN', true), 'blocked', 'a shield blocks chaos');
  assert.strictEqual(room.applyFx(t2.id, room.ultFx('ink'), non.id, 'INK BOMB', true), 'ok');
  assert.ok(t2.effects.some((e) => e.kind === 'chaos' && e.type === 'ink'));
  assert.strictEqual(room.raceMult(t2, room.s.t), m0, 'chaos changes the phone, not the speed');
}
while (room.step().kind === 'raceRun') run(1);
const R = room.s.race; assert.ok(R.done && R.result.length === 10);
go('conclusion');
assert.strictEqual(room.step().kind, 'recap'); room.tick(600000); assert.strictEqual(room.step().kind, 'recap', 'summary slide waits for the Host');
assert.ok(room.setTalk('conclusion', { deck: 'd1', from: 9, to: 12 }).ok);
room.next(); assert.strictEqual(room.step().id, 'conclusion.talk', 'teacher summary slides after the recap');
assert.deepStrictEqual([room.s.slide.idx, room.s.slide.on], [9, true], 'end summary shows its own pages');
room.tick(600000); assert.strictEqual(room.step().id, 'conclusion.talk', 'end summary waits for the Host');
room.next(); assert.strictEqual(room.step().kind, 'conclusion');

for (const p of room.list()) assert.strictEqual(room.total(p), learnBefore[p.id], 'gold and race never change the score');
for (const p of room.list()) assert.ok(p.gold >= 0, 'no negative Gold');
for (const [k2, v] of Object.entries(room.s.stock)) assert.ok(v >= 0, 'stock not negative ' + k2);
for (const x of room.s.sold.filter((y) => y.id)) { const p = room.player(x.id), u = PD.ULTS[x.lot]; assert.ok(u.phase === 1 ? p.status === 'racer' : p.status === 'nonracer', 'auction group respected'); }
assert.strictEqual(room.s.sold.length, 11, '5 racer lots + 6 supporter lots (3 chaos)');
for (const p of room.list()) { const spentAuction = room.s.sold.filter((x) => x.id === p.id).reduce((s, x) => s + x.price, 0), spentShop = Object.entries(p.items).reduce((s, [k3, n]) => s + PD.ITEMS[k3].price * n, 0); assert.strictEqual(p.gold, 100 - spentAuction - spentShop, 'Gold spent exactly once for ' + p.nick); }
console.log('engine tests passed ·', room.s.sold.map((x) => x.lot + '=' + (x.id ? room.player(x.id).nick + ' ' + x.price : '-')).join(' · '), '· winner', room.player(R.result[0].id).nick);
