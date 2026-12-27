// The charts of the desk. Every one can be read with the mouse, with the arrow keys, and as a table.
// The colours were checked for colour-blind people; names and numbers next to them are always in the text colour.
import { t, h } from '/i18n.js';
import { $ } from '/desk/kit.js';
const NS = 'http://www.w3.org/2000/svg', H = 216, TOP = 12, LOW = 26;
const svg = (name, set = {}, ...inside) => { const e = document.createElementNS(NS, name); for (const k in set) e.setAttribute(k, set[k]); e.append(...inside); return e; };
const html = (name, cls, ...inside) => { const e = document.createElement(name); if (cls) e.className = cls; e.append(...inside.filter(x => x !== null)); return e; };
const pen = document.createElement('canvas').getContext('2d'), wide = s => { pen.font = '500 12.5px "Readex Pro", "Segoe UI", sans-serif'; return pen.measureText(s).width; };
export const sum = list => list.reduce((a, b) => a + b, 0);

function steps(top, unit = 1) { // clean numbers for the axis, never more than five of them
  const raw = Math.max(top / unit, 1) / 4, ten = 10 ** Math.floor(Math.log10(raw)), one = Math.max(1, [1, 2, 2.5, 5, 10].map(x => x * ten).find(x => x >= raw)), whole = Math.ceil(one);
  const out = []; for (let v = 0; v < top / unit + whole; v += whole) out.push(v * unit); return out;
}

/* ---------- the small window with the numbers ---------- */
const tip = html('div', 'tip'); tip.hidden = true; tip.setAttribute('role', 'status'); document.body.append(tip);
function tell(x, y, title, rows) {
  tip.replaceChildren(html('b', '', title), ...rows.map(([value, name, tone]) => { const key = html('i', tone); return html('p', '', key, html('strong', '', value), html('span', '', name)); }));
  tip.hidden = false; const r = tip.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + 'px'; tip.style.top = (y - r.height - 14 < 8 ? y + 18 : y - r.height - 14) + 'px';
}
export const quiet = () => { tip.hidden = true; }; addEventListener('scroll', quiet, { passive: true });

/* ---------- columns and lines over time ---------- */
// series: [{name, values, tone: 'c1' | 'c2'}]. Columns stand on top of each other, lines have their own height.
function plot(box, { kind, labels, titles, series, show, unit, about, zero }) {
  const n = labels.length, column = i => sum(series.map(s => s.values[i])), top = Math.max(...labels.map((_, i) => (kind === 'bars' ? column(i) : Math.max(...series.map(s => s.values[i])))));
  const ticks = steps(top, unit), max = ticks.at(-1), W = box.clientWidth, left = Math.ceil(Math.max(...ticks.map(v => wide(show(v))))) + 12, band = (W - left - 4) / n, y = v => H - LOW - (v / max) * (H - LOW - TOP), x = i => left + band * (i + .5);
  const pic = svg('svg', { width: W, height: H, role: 'img', 'aria-label': about });
  for (const v of ticks) pic.append(svg('line', { x1: left, x2: W, y1: y(v), y2: y(v), class: v ? 'grid' : 'base' }), svg('text', { x: left - 10, y: y(v) + 4, class: 'tick', 'text-anchor': 'end' }, show(v)));
  const every = Math.max(1, Math.ceil((Math.max(...labels.map(wide)) * 1.5 + 8) / band)); // names that would touch are left out, the newest one always stays
  labels.forEach((s, i) => { if ((zero ? i : n - 1 - i) % every === 0) { const half = wide(s) / 2, edge = Math.min(Math.max(x(i), left + half - 6), W - half); pic.append(svg('text', { x: edge, y: H - 7, class: 'tick', 'text-anchor': 'middle' }, s)); } });
  const groups = [], rule = svg('line', { y1: TOP, y2: H - LOW, class: 'rule' }), dots = svg('g');
  if (kind === 'bars') {
    const w = Math.min(24, Math.max(3, band * .66));
    labels.forEach((_, i) => {
      const g = svg('g', { class: 'col' }); let from = 0; const parts = series.filter(s => s.values[i] > 0);
      parts.forEach((s, k) => { const a = y(from) - (k ? 2 : 0), b = y(from += s.values[i]), tall = Math.max(1.5, a - b), last = k === parts.length - 1, r = last ? Math.min(4, w / 2, tall) : 0, l = x(i) - w / 2; g.append(svg('path', { class: s.tone, d: `M${l} ${a}v${r - tall}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${a}z` })); });
      groups.push(g); pic.append(g);
    });
  } else {
    for (const s of series) {
      const line = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');
      if (series.length === 1) pic.append(svg('path', { class: s.tone + ' wash', d: `${line}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}z` }));
      pic.append(svg('path', { class: s.tone + ' line', d: line }), svg('circle', { class: s.tone + ' dot', cx: x(n - 1), cy: y(s.values[n - 1]), r: 5 }));
    }
    pic.append(rule, dots);
  }
  box.replaceChildren(pic); let at = -1;
  const mark = i => {
    if (i === at) return; at = i; groups.forEach((g, k) => g.classList.toggle('dim', i >= 0 && k !== i)); rule.classList.toggle('on', i >= 0); dots.replaceChildren();
    if (i < 0) return quiet(); if (kind === 'lines') { rule.setAttribute('x1', x(i)); rule.setAttribute('x2', x(i)); dots.append(...series.map(s => svg('circle', { class: s.tone + ' dot', cx: x(i), cy: y(s.values[i]), r: 5 }))); }
    const r = pic.getBoundingClientRect(); tell(r.left + x(i), r.top + y(kind === 'bars' ? column(i) : Math.max(...series.map(s => s.values[i]))), titles[i], [...series.map(s => [show(s.values[i]), s.name, s.tone]), ...(kind === 'bars' && series.length > 1 ? [[show(column(i)), t('a_total'), '']] : [])]);
  };
  pic.onpointermove = e => { const i = Math.floor((e.clientX - pic.getBoundingClientRect().left - left) / band); mark(i >= 0 && i < n ? i : -1); }; pic.onpointerleave = () => mark(-1);
  box.onkeydown = e => { const go = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (e.key === 'Escape') return mark(-1); if (!go) return; e.preventDefault(); mark(at < 0 ? (go > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, at + go))); }; box.onblur = () => mark(-1);
}

const table = (head, rows) => { const b = document.createElement('tbody'), top = document.createElement('tr'), t0 = document.createElement('thead'); for (const x of head) { const c = html('th', '', x); c.scope = 'col'; top.append(c); } t0.append(top); for (const r of rows) { const tr = document.createElement('tr'); r.forEach((x, i) => { const c = html(i ? 'td' : 'th', '', x); if (!i) c.scope = 'row'; tr.append(c); }); b.append(tr); } return html('div', 'scroll', html('table', '', t0, b)); };
const watch = new ResizeObserver(list => { for (const { target } of list) target.draw?.(); });

// One white card: a title, what is meant, the chart, and the same numbers as a table.
export function card(title, sub, { cls = '' } = {}) { const e = html('section', 'card ' + cls, html('header', '', html('h2', '', title), sub ? html('p', 'fine', sub) : null)); return e; }
export function chart({ title, sub, cls, axis, ...d }) {
  const box = card(title, sub, { cls }), empty = !d.series.some(s => s.values.some(Boolean)); if (empty) { box.append(html('p', 'none', t('a_nothing'))); return box; }
  if (d.series.length > 1) box.append(html('ul', 'legend', ...d.series.map(s => html('li', '', html('i', s.tone + (d.kind === 'lines' ? ' stroke' : '')), s.name))));
  const area = html('div', 'plot'); area.tabIndex = 0; area.setAttribute('role', 'group'); area.setAttribute('aria-label', title); area.dir = 'ltr'; area.draw = () => plot(area, { ...d, about: title }); watch.observe(area);
  const rows = table([axis, ...d.series.map(s => s.name)], d.titles.map((x, i) => [x, ...d.series.map(s => d.show(s.values[i]))]).reverse()); rows.hidden = true;
  const flip = html('button', 'link flip', t('a_table')); flip.type = 'button'; flip.onclick = () => { rows.hidden = !rows.hidden; area.hidden = !rows.hidden; flip.textContent = t(rows.hidden ? 'a_table' : 'a_chart'); if (rows.hidden) area.draw(); };
  $('header', box).append(flip); box.append(area, rows); return box;
}

/* ---------- lists with bars, and one whole in parts ---------- */
export function bars(rows, { tone = 'c1', show, note } = {}) { // rows: [name, number]
  const most = Math.max(1, ...rows.map(r => r[1]));
  return html('ul', 'bars', ...rows.map(([name, n], i) => { const fill = html('b', tone); fill.style.width = (n / most) * 100 + '%'; const hint = note?.(n, i); return html('li', '', html('span', '', name), html('i', '', fill), html('strong', '', show(n)), hint ? html('small', '', hint) : null); }));
}
export function parts(rows, show) { // rows: [name, number, tone]
  const all = sum(rows.map(r => r[1])) || 1, bar = html('div', 'parts'), some = rows.filter(r => r[1]);
  for (const [name, n, tone] of some) { const p = html('span', tone, n / all > .09 ? Math.round(n / all * 100) + '%' : ''); p.style.flexGrow = n; p.title = `${name}: ${show(n)}`; bar.append(p); }
  return html('div', '', bar, html('ul', 'legend', ...some.map(([name, n, tone]) => html('li', '', html('i', tone), `${name}: ${show(n)}`))));
}
