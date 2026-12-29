export const LABEL = { rr: 'Pontos corridos', sw: 'Suíço', x0: 'Até sobrar um X-0', top: 'Top cut (suíço)' };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rounds = n => Math.max(1, Math.ceil(Math.log2(n)));

export function standings(stage) {
  const s = new Map(stage.ids.map((id, seed) => [id, { id, seed, pts: 0, w: 0, l: 0, d: 0, byes: 0, opp: [] }]));
  for (const round of stage.r) for (const [a, b, res] of round) {
    const x = s.get(a), y = s.get(b);
    if (b < 0) { x.w++; x.pts += 3; x.byes++; continue; }
    if (!res) { x.opp.push(b); y.opp.push(a); continue; }
    x.opp.push(b); y.opp.push(a);
    if (res === 3) { x.d++; y.d++; x.pts++; y.pts++; }
    else { const [win, lose] = res === 1 ? [x, y] : [y, x]; win.w++; win.pts += 3; lose.l++; }
  }
  const rate = p => { const g = p.w + p.l + p.d - p.byes; return g ? Math.max(1 / 3, (p.pts - p.byes * 3) / (g * 3)) : 1 / 3; };
  const avg = (list, f) => list.length ? list.reduce((t, i) => t + f(s.get(i)), 0) / list.length : 0;
  const all = [...s.values()];
  all.forEach(p => p.omw = avg(p.opp, rate));
  all.forEach(p => p.oomw = avg(p.opp, o => o.omw));
  return all.sort((a, b) => b.pts - a.pts || b.omw - a.omw || b.oomw - a.oomw || a.seed - b.seed);
}

function roundRobin(ids) {
  const a = [...ids]; if (a.length % 2) a.push(-1);
  return Array.from({ length: a.length - 1 }, () => {
    const round = Array.from({ length: a.length / 2 }, (_, i) => {
      let x = a[i], y = a[a.length - 1 - i]; if (x < 0) [x, y] = [y, x];
      return [x, y, y < 0 ? 1 : 0];
    });
    a.splice(1, 0, a.pop());
    return round;
  });
}

export function swissRound(stage) {
  if (stage.k === 'top' && !stage.r.length) {
    const q = [...stage.ids], out = [];
    while (q.length > 1) out.push([q.shift(), q.pop(), 0]);
    if (q.length) out.push([q[0], -1, 1]);
    return out;
  }
  const table = standings(stage);
  const order = stage.r.length ? table.map(p => p.id) : shuffle([...stage.ids]);
  const played = new Set(stage.r.flat().map(([a, b]) => a + ':' + b));
  const met = (a, b) => played.has(a + ':' + b) || played.has(b + ':' + a);
  let steps = 0;
  const pair = list => {
    if (!list.length) return [];
    const [a, ...rest] = list;
    for (const b of rest) {
      if (met(a, b) || ++steps > 20000) continue;
      const tail = pair(rest.filter(i => i !== b));
      if (tail) return [[a, b, 0], ...tail];
    }
    return null;
  };
  const greedy = list => list.length ? [[list[0], list[1], 0], ...greedy(list.slice(2))] : [];
  if (order.length % 2 === 0) return pair(order) || greedy(order);
  const byes = id => table.find(p => p.id === id).byes;
  const candidates = [...order].reverse().sort((a, b) => byes(a) - byes(b));
  for (const bye of candidates) {
    steps = 0;
    const found = pair(order.filter(i => i !== bye));
    if (found) return [...found, [bye, -1, 1]];
  }
  const bye = candidates[0];
  return [...greedy(order.filter(i => i !== bye)), [bye, -1, 1]];
}

export function newStage(k, ids) {
  const stage = { k, ids, max: k === 'x0' ? 0 : rounds(ids.length), r: [], done: false };
  stage.r = k === 'rr' ? roundRobin(ids) : [swissRound(stage)];
  return stage;
}

export const complete = stage => stage.r.every(r => r.every(m => m[2]));
export const unbeaten = stage => standings(stage).filter(p => !p.l && !p.d);
export const isOver = stage => complete(stage) && (stage.k === 'rr' || (stage.k === 'x0' ? unbeaten(stage).length <= 1 : stage.r.length >= stage.max));

export function create(name, players, mode) {
  return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n: name, mode, p: players, s: [newStage(mode, shuffle(players.map((_, i) => i)))] };
}

export function validate(t) {
  const n = t?.p?.length;
  const id = i => Number.isInteger(i) && i >= 0 && i < n;
  const ok = typeof t?.n === 'string' && ['rr', 'sw', 'x0'].includes(t.mode) && n >= 2 && n <= 64 && t.p.every(x => typeof x === 'string')
    && Array.isArray(t.s) && t.s.length >= 1 && t.s.every(s => s.k in LABEL && Array.isArray(s.ids) && s.ids.every(id) && Number.isInteger(s.max) && Array.isArray(s.r) && s.r.length
      && s.r.every(r => r.every(([a, b, res]) => s.ids.includes(a) && (b === -1 || s.ids.includes(b)) && [0, 1, 2, 3].includes(res))));
  if (!ok) throw new Error('Dados de campeonato inválidos');
  return t;
}
