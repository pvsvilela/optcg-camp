import assert from 'node:assert';
import { create, complete, isOver, swissRound, standings, newStage, unbeaten, validate } from './core.js';
for (const mode of ['rr', 'sw', 'x0']) for (let n = 2; n <= 33; n++) {
  const t = create('t', Array.from({ length: n }, (_, i) => 'j' + i), mode), s = t.s[0];
  for (let guard = 0; guard < 80; guard++) {
    s.r.flat().forEach(m => m[2] ||= 1 + (Math.random() < .5));
    if (isOver(s)) break;
    s.r.push(swissRound(s));
  }
  assert(complete(s) && isOver(s), `${mode} ${n}`);
  if (mode === 'rr') assert.equal(s.r.flat().filter(m => m[1] >= 0).length, n * (n - 1) / 2);
  if (mode === 'x0') assert(unbeaten(s).length <= 1);
  for (const r of s.r) assert.equal(new Set(r.flatMap(m => [m[0], m[1]]).filter(i => i >= 0)).size, n);
  const top = newStage('top', standings(s).slice(0, 8).map(p => p.id));
  assert(top.r[0].length); validate(JSON.parse(JSON.stringify(t)));
}
console.log('ok');
