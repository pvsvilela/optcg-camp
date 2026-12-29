import { LABEL, standings, swissRound, newStage, complete, unbeaten, isOver, create, validate } from './core.js';

const KEY = 'optcg:camps';
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let camps = [];
try { camps = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
let shared = null;
let draft = [];

function addPlayers(text) {
  const skipped = [];
  for (const raw of text.split(/[\n,;]+/)) {
    const name = raw.replace(/^\s*\d+\s*[.)\-]\s*/, '').trim().slice(0, 40);
    if (!name) continue;
    if (draft.some(x => x.toLowerCase() === name.toLowerCase())) skipped.push(name);
    else if (draft.length < 64) draft.push(name);
    else { toast('O limite é de 64 jogadores.'); break; }
  }
  if (skipped.length) toast('Já está na lista: ' + skipped.join(', '));
  drawPlayers();
}

function drawPlayers() {
  const n = draft.length;
  $('#chips').innerHTML = draft.map((p, i) => `<li><span class="mono">${i + 1}</span>${esc(p)}<button type="button" data-rm="${i}" aria-label="Remover ${esc(p)}">×</button></li>`).join('');
  $('#count').textContent = n < 2 ? (n ? 'Adicione mais 1 jogador.' : 'Digite um nome e aperte Enter, ou cole uma lista.')
    : `${n} jogadores${n % 2 ? ', com 1 bye por rodada' : ''}${n > 8 ? '. Top 8 disponível no corte' : ''}.`;
  $('#create').textContent = n < 2 ? 'Criar campeonato' : `Criar campeonato com ${n} jogadores`;
  $('#chips').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { draft.splice(+b.dataset.rm, 1); drawPlayers(); $('#add').focus(); });
}

const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(camps)); } catch { toast('Não foi possível salvar neste navegador. Baixe o arquivo do campeonato.'); } };
const toast = msg => { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(el.t); el.t = setTimeout(() => el.hidden = true, 3500); };

async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
async function encode(t) {
  const z = await pipe(new TextEncoder().encode(JSON.stringify(t)), new CompressionStream('gzip'));
  return btoa(String.fromCharCode(...z)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function decode(code) {
  const z = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  return validate(JSON.parse(new TextDecoder().decode(await pipe(z, new DecompressionStream('gzip')))));
}

function importCopy(t) {
  const copy = { ...validate(t), id: create('', ['a', 'b'], 'rr').id };
  camps.unshift(copy); persist(); shared = null; location.hash = 'c/' + copy.id;
}

function home() {
  app.innerHTML = `
  <section class="panel"><h1>Novo campeonato</h1>
    <form id="new">
      <label>Nome<input name="n" required maxlength="60" placeholder="Liga de sábado"></label>
      <div class="players"><label for="add">Jogadores</label>
        <div class="add"><input id="add" placeholder="Nome do jogador" autocomplete="off" enterkeyhint="enter"><button type="button" id="addBtn">Adicionar</button></div>
        <p id="count" class="muted" aria-live="polite"></p><ul id="chips"></ul></div>
      <fieldset><legend>Primeira fase</legend>
        <label class="opt"><input type="radio" name="mode" value="rr" checked><span><b>Pontos corridos</b>Todos contra todos, com corte para Top 8 no suíço.</span></label>
        <label class="opt"><input type="radio" name="mode" value="sw"><span><b>Suíço</b>Rodadas por pontuação, com corte para Top 8 no suíço.</span></label>
        <label class="opt"><input type="radio" name="mode" value="x0"><span><b>Até sobrar um X-0</b>Todos jogam até restar um único invicto.</span></label>
      </fieldset>
      <button class="primary" id="create">Criar campeonato</button>
    </form>
  </section>
  <section><h2>Seus campeonatos</h2>
    ${camps.map(t => `<div class="row"><a href="#c/${esc(t.id)}">${esc(t.n)}</a><span class="mono">${t.p.length} jogadores</span><button data-del="${esc(t.id)}">Excluir</button></div>`).join('') || '<p class="muted">Nenhum campeonato salvo. Crie o primeiro no formulário.</p>'}
    <label class="file">Importar arquivo .json<input type="file" id="file" accept=".json"></label>
  </section>`;
  const input = $('#add');
  const commit = () => { addPlayers(input.value); input.value = ''; input.focus(); };
  $('#addBtn').onclick = commit;
  input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } };
  input.onpaste = e => { const text = e.clipboardData.getData('text'); if (/[\n,;]/.test(text)) { e.preventDefault(); addPlayers(text); } };
  drawPlayers();
  $('#new').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (input.value.trim()) commit();
    const players = [...draft];
    if (players.length < 2) return toast('Adicione pelo menos 2 jogadores.');
    const t = create(f.get('n').trim(), players, f.get('mode'));
    draft = []; camps.unshift(t); persist(); location.hash = 'c/' + t.id;
  };
  $('#file').onchange = async e => { try { importCopy(JSON.parse(await e.target.files[0].text())); } catch { toast('Esse arquivo não é um campeonato válido.'); } };
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (confirm('Excluir este campeonato?')) { camps = camps.filter(t => t.id !== b.dataset.del); persist(); home(); } });
}

const table = (t, stage) => `<div class="scroll"><table><tr><th>#</th><th>Jogador</th><th>Pts</th><th>V-D-E</th><th>OMW%</th></tr>${standings(stage).map((p, i) =>
  `<tr><td>${i + 1}</td><td>${esc(t.p[p.id])}</td><td>${p.pts}</td><td>${p.w}-${p.l}-${p.d}</td><td>${p.opp.length ? (p.omw * 100).toFixed(1) : '·'}</td></tr>`).join('')}</table></div>`;

function view(t, readOnly) {
  const si = t.s.length - 1, stage = t.s[si], over = stage.done, multi = stage.k === 'rr';
  const side = (ri, mi, v, id, res) => `<button class="p ${res === v ? 'win' : res && res !== 3 ? 'loss' : ''}" data-m="${ri},${mi},${v}" aria-pressed="${res === v}">${res === v ? '▲ ' : res && res !== 3 ? '▼ ' : ''}${esc(t.p[id])}</button>`;
  const round = (r, ri) => {
    const lock = readOnly || over || (!multi && ri < stage.r.length - 1);
    const left = r.filter(m => !m[2]).length;
    return `<details ${multi ? (ri === Math.max(0, stage.r.findIndex(x => x.some(m => !m[2]))) ? 'open' : '') : (ri === stage.r.length - 1 ? 'open' : '')}>
    <summary>Rodada ${ri + 1}<span class="mono">${left ? left + ' pendente(s)' : 'completa'}</span></summary>
    <fieldset ${lock ? 'disabled' : ''}>${r.map(([a, b, res], mi) => b < 0 ? `<p class="muted">${esc(t.p[a])} tem bye (vitória)</p>` :
      `<div class="match">${side(ri, mi, 1, a, res)}<button class="draw ${res === 3 ? 'win' : ''}" data-m="${ri},${mi},3" aria-pressed="${res === 3}">Empate</button>${side(ri, mi, 2, b, res)}</div>`).join('')}</fieldset></details>`;
  };
  let action = '';
  if (!readOnly) {
    if (!over && isOver(stage)) action = '<button class="primary" id="finish">Marcar como finalizado</button>';
    else if (!over && !multi && complete(stage)) action = '<button class="primary" id="next">Gerar próxima rodada</button>';
    else if (over && (stage.k === 'rr' || stage.k === 'sw') && t.p.length > 2) action = `<button class="primary" id="cut">Fazer corte Top ${Math.min(8, t.p.length)}</button>`;
  }
  const champ = over && (stage.k === 'top' || stage.k === 'x0') ? `<p class="champ">Campeão: ${esc(t.p[(stage.k === 'x0' && unbeaten(stage)[0] || standings(stage)[0]).id])}</p>` : '';
  app.innerHTML = `
  <div class="head"><div><h1>${esc(t.n)}</h1><p class="muted">${LABEL[stage.k]}${stage.max ? `, ${stage.max} rodadas` : ''}. Vitória 3, empate 1.</p></div>
    <div class="tools">${readOnly ? '<button class="primary" id="import">Importar para este aparelho</button>' : '<button id="share">Compartilhar link</button><button id="down">Baixar arquivo</button><button id="undo">Desfazer etapa</button>'}</div></div>
  ${readOnly ? '<p class="alert">Cópia compartilhada, somente leitura. Ela mostra o campeonato no momento em que o link foi gerado.</p>' : ''}${champ}
  <div class="cols"><section><h2>Partidas</h2>${stage.r.map(round).join('')}${action}</section>
  <section><h2>Classificação</h2>${table(t, stage)}${t.s.slice(0, -1).map(s => `<details><summary>${LABEL[s.k]} (encerrada)</summary>${table(t, s)}</details>`).join('')}</section></div>`;

  if (readOnly) { $('#import').onclick = () => importCopy(t); return; }
  const update = () => { persist(); const y = scrollY; view(t); scrollTo(0, y); };
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    const [r, m, v] = b.dataset.m.split(',').map(Number);
    stage.r[r][m][2] = stage.r[r][m][2] === v ? 0 : v; update();
  });
  const on = (id, fn) => { const el = $('#' + id); if (el) el.onclick = fn; };
  on('next', () => { stage.r.push(swissRound(stage)); update(); });
  on('finish', () => { stage.done = true; update(); });
  on('cut', () => { t.s.push(newStage('top', standings(stage).slice(0, 8).map(p => p.id))); update(); });
  on('undo', () => {
    if (!confirm('Desfazer a última etapa (finalização, rodada ou corte)?')) return;
    if (stage.done) stage.done = false;
    else if (!multi && stage.r.length > 1) stage.r.pop();
    else if (si > 0) t.s.pop();
    else return toast('Nada para desfazer. Toque de novo em um resultado para apagá-lo.');
    update();
  });
  on('share', async () => {
    const url = location.origin + location.pathname + '#s/' + await encode(t);
    try { await navigator.clipboard.writeText(url); toast('Link copiado.'); } catch { prompt('Copie o link:', url); }
  });
  on('down', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(t)], { type: 'application/json' }));
    a.download = 'campeonato-optcg.json'; a.click(); URL.revokeObjectURL(a.href);
  });
}

async function route() {
  const [kind, value] = location.hash.slice(1).split('/');
  if (kind === 's') {
    try { shared = await decode(value); view(shared, true); } catch { home(); toast('Link inválido ou incompleto. Peça o arquivo .json.'); }
    return;
  }
  const t = kind === 'c' && camps.find(c => c.id === value);
  t ? view(t) : home();
}
addEventListener('hashchange', route);
route();
