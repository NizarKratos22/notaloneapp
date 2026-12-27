import { test } from 'node:test';
import assert from 'node:assert/strict';
process.env.FAIR_SECONDS = '2';
const { me, vip, pair, online, pause } = await import('./support/helper.js');
const next = (p, f = {}) => p.s.send({ t: 'next', ...f }), bye = (...l) => l.forEach(p => p.s.close());

test('choosing who you meet costs gems for that match, and only for the one who chose', async () => {
  const p = await pair({ gender: 'm' }, { gender: 'f' }, { gender: 'f' }); assert.equal(p.ma.paid, 10); assert.equal(p.ma.me.gems, 20); assert.equal(p.mb.paid, 0); assert.equal((await me(p.b)).gems, 30); p.end();
});
test('the filter is respected, also by people who prefer not to say', async () => {
  const a = await online({ gender: 'm' }), x = await online({ gender: 'x' }), m = await online({ gender: 'm' }); next(a, { gender: 'f' }); next(x); next(m); await x.s.wait('matched'); // x and m meet each other
  assert.ok(!a.s.got.some(g => g.t === 'matched')); assert.equal((await me(a.u)).gems, 30); // waiting is free
  const w = await online({ gender: 'f' }); next(w); await a.s.wait('matched'); bye(a, x, m, w);
});
test('filters add up, and without enough gems the search does not start', async () => {
  const a = await online(), b = await online({ langs: ['Deutsch', 'Derja'], interests: ['Food'] }); next(a, { gender: 'f', lang: 'Deutsch', interest: 'Food' }); next(b); assert.equal((await a.s.wait('matched')).paid, 20);
  a.s.send({ t: 'live', room: (await b.s.wait('matched')).room }); await pause(100); next(a, { gender: 'f', lang: 'Deutsch' }); assert.equal((await a.s.wait('gems')).need, 15); bye(a, b);
});
test('two people who pick the same interest meet, also when it is in neither profile', async () => {
  const p = await pair({ interests: [] }, { interests: ['Food'] }, { interest: 'Gaming' }, { interest: 'Gaming' }); assert.deepEqual(p.ma.shared.interests, ['Gaming']); assert.deepEqual(p.mb.shared.interests, ['Gaming']); assert.equal(p.ma.paid, 5); assert.equal(p.mb.paid, 5);
  assert.equal(p.ma.call.like, 'Food'); assert.equal(p.mb.call.like, ''); p.end(); // the call is still drawn from the profile alone
});
test('a choice nobody fits finds nobody, and searching everyone instead is free', async () => {
  const a = await online({ interests: [] }), b = await online({ interests: ['Food'] }); next(a, { interest: 'Gaming' }); next(b, { interest: 'Tech' }); await pause(2500); assert.ok(![a, b].some(p => p.s.got.some(g => g.t === 'matched')));
  next(b); await pause(1700); assert.ok(!a.s.got.some(g => g.t === 'matched')); next(a, { max: 0 }); assert.equal((await a.s.wait('matched')).paid, 0); assert.equal((await b.s.wait('matched')).paid, 0); assert.equal((await me(a.u)).gems, 30); bye(a, b);
});
test('VIP chooses without paying', async () => {
  const a = await online(), b = await online(); await vip(a.u); next(a, { gender: 'f', lang: 'Derja', interest: 'Music' }); next(b); const m = await a.s.wait('matched'); assert.equal(m.paid, 0); assert.equal(m.me.gems, 30); bye(a, b);
});
test('someone with a common language is found first', async () => {
  const it = await online({ langs: ['Italiano'], interests: ['Tech'] }), fr = await online({ langs: ['Français'], interests: ['Tech'] }), me2 = await online({ langs: ['Français', 'Derja'], interests: ['Food'] });
  next(it); await pause(50); next(me2); await pause(300); assert.ok(!me2.s.got.some(g => g.t === 'matched')); next(fr); assert.equal((await me2.s.wait('matched')).name, fr.u.name); bye(it, fr, me2);
});
test('people with no common language still meet when nobody else is here', async () => {
  const p = await pair({ langs: ['Italiano'] }, { langs: ['Deutsch'] }); assert.deepEqual(p.ma.shared.langs, []); p.end();
});
