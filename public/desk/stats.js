// How things go: what happens right now, the main numbers with the period before, and the charts.
import { t, h, esc } from '/i18n.js';
import { $, $$, api, num, dt, dayName, csv } from '/desk/kit.js';
import { chart, card, bars, parts, sum, quiet } from '/desk/chart.js';
const LIVE = ['online', 'calls', 'looking', 'waiting', 'vips'], RANGES = [7, 30, 91, 365];
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, time = s => (s < 6000 ? clock(s) : t('a_hours', { n: num(s / 3600, 1) }));
let root, data, timer, turn = 0, latest, range = Number(localStorage.deskRange) || 30, sample = sessionStorage.deskSample === '1';

const TILES = [ // what, how it is written, and whether more is good news
  ['money', dt, 1], ['joined', num, 1], ['active', n => num(n, n < 10 ? 1 : 0), 1], ['calls', num, 1], ['length', time, 1], ['buyers', num, 1], ['wait', time, -1], ['peak', num, 1], ['reports', num, -1]];
function tile([k, show, good]) {
  const now = data.total[k], old = data.prev?.[k], both = now !== null && old !== null && old !== undefined, change = both && old ? Math.round((now - old) / old * 100) : null;
  const sign = change ? `<span class="${Math.sign(change) === good ? 'up' : 'down'}"><i>${change > 0 ? '▲' : '▼'}</i> ${num(Math.abs(change))}%</span>` : '';
  return `<li class="${k}"><span>${h('d_kpi_' + k)}</span><b>${now === null ? '–' : esc(show(now))}</b><small>${both ? `${sign}<span>${h('a_before', { n: show(old) })}</span>` : h('a_first')}</small></li>`;
}

// Days as they are, 91 days as weeks, a year as months.
function groups() {
  const days = data.days; if (days.length <= 31) return days.map(d => [d]);
  if (days.length <= 91) return Array.from({ length: 13 }, (_, i) => days.slice(i * 7, i * 7 + 7));
  return [...days.reduce((m, d) => m.set(d.day.slice(0, 7), [...(m.get(d.day.slice(0, 7)) ?? []), d]), new Map()).values()];
}
function charts() {
  const g = groups(), daily = g[0].length === 1, months = data.days.length > 91, of = k => g.map(x => sum(x.map(d => d[k]))), mean = k => g.map(x => Math.round(sum(x.map(d => d[k])) / x.length * 10) / 10);
  const labels = g.map(x => (months ? dayName(x[0].day, { month: 'short' }) : dayName(x[0].day))), full = { weekday: 'long', day: 'numeric', month: 'long' }, titles = g.map(x => (months ? dayName(x[0].day, { month: 'long', year: 'numeric' }) : daily ? dayName(x[0].day, full) : `${dayName(x[0].day)} – ${dayName(x.at(-1).day)}`));
  const base = { labels, titles, axis: t('a_date'), show: num }, hour = i => `${String(i).padStart(2, '0')}:00`, some = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
  const steps = card(t('d_chart_steps'), t('a_steps_p')), first = data.steps[0].n; steps.append(first ? bars(data.steps.map(s => [t('d_step_' + s.step), s.n]), { show: num, note: n => (first ? Math.round(n / first * 100) + '%' : '') }) : Object.assign(document.createElement('p'), { className: 'none', textContent: t('a_nothing') }));
  const crowd = card(t('d_chart_crowd'), t('a_crowd_p', { n: num(data.crowd) })), speak = card(t('a_langs'), t('a_crowd_p', { n: num(data.crowd) })), title = k => Object.assign(document.createElement('h3'), { textContent: t(k) }); if (!data.crowd) for (const x of [crowd, speak]) x.append(Object.assign(document.createElement('p'), { className: 'none', textContent: t('a_nothing') })); else { crowd.append(parts([[t('who_f'), data.gender.f ?? 0, 'c3'], [t('who_m'), data.gender.m ?? 0, 'c1'], [t('a_noanswer'), data.gender.x ?? 0, 'c0']], num), title('a_ages'), bars(['18-24', '25-34', '35-44', '45+'].map(k => [k, data.ages[k] ?? 0]), { show: num })); speak.append(bars(some(data.langs).map(([k, n]) => [k === 'Derja' ? t('land_derja') : k, n]), { show: num })); }
  const why = card(t('d_chart_reasons')), said = some(data.reasons); why.append(said.length ? bars(said.map(([k, n]) => [t('r_' + k), n]), { show: num, tone: 'c2' }) : Object.assign(document.createElement('p'), { className: 'none', textContent: t('a_nothing') }));
  const sold = card(t('d_chart_sold')); sold.append(data.sold.length ? bars(data.sold.map(s => [t('pr_' + s.product), s.money]), { show: dt, note: (_, i) => t('a_times', { n: num(data.sold[i].n) }) }) : Object.assign(document.createElement('p'), { className: 'none', textContent: t('a_nothing') }));
  $('#charts').replaceChildren(
    chart({ ...base, title: t('d_chart_money'), cls: 'big', kind: 'bars', unit: 1000, show: dt, series: [{ name: t('vip_h'), values: of('vip'), tone: 'c1' }, { name: t('gems_h'), values: of('gems'), tone: 'c2' }] }), sold,
    chart({ ...base, title: t('d_chart_joined'), kind: 'lines', series: [{ name: t('d_kpi_joined'), values: of('joined'), tone: 'c1' }, { name: t('d_kpi_approved'), values: of('approved'), tone: 'c2' }] }),
    chart({ ...base, title: t('d_chart_active'), sub: daily ? '' : t('a_average'), kind: 'lines', show: n => num(n, 1), series: [{ name: t('d_kpi_active'), values: mean('active'), tone: 'c1' }] }),
    chart({ ...base, title: t('d_chart_calls'), kind: 'bars', series: [{ name: t('d_kpi_calls'), values: of('calls'), tone: 'c1' }] }),
    chart({ title: t('d_chart_hours'), sub: t('a_hours_p'), axis: t('a_hour'), kind: 'bars', zero: true, show: num, labels: data.hours.map((_, i) => String(i)), titles: data.hours.map((_, i) => `${hour(i)} – ${hour((i + 1) % 24)}`), series: [{ name: t('d_kpi_calls'), values: data.hours, tone: 'c1' }] }),
    steps, why, crowd, speak);
}
function draw() {
  $('#tiles').innerHTML = TILES.map(tile).join(''); $('#example').hidden = !sample; const open = $$('#charts > .card').map(c => { const s = $('.scroll:not([hidden])', c); return s && [s.scrollTop, c.contains(document.activeElement)]; }); charts();
  $$('#charts > .card').forEach((c, i) => { if (!open[i] || !$('.flip', c)) return; $('.flip', c).click(); $('.scroll', c).scrollTop = open[i][0]; if (open[i][1]) $('.flip', c).focus({ preventScroll: true }); });
}
async function load() {
  clearTimeout(timer); const mine = ++turn; root.ariaBusy = true;
  try { const v = await api(`stats?range=${range}${sample ? '&example=1' : ''}`); if (mine !== turn) return; const same = JSON.stringify(v) === JSON.stringify(data); data = v; if (!same || !$('#charts').firstChild) draw(); } catch { if (mine === turn) timer = setTimeout(load, 4000); return; }
  root.ariaBusy = false; timer = setTimeout(load, 6e4);
}
export function open(el) {
  root = el; data = null;
  el.innerHTML = `<div class="tools"><fieldset class="pick"><legend class="sr">${h('a_range')}</legend>${RANGES.map(n => `<label><input type="radio" name="range" value="${n}" ${n === range ? 'checked' : ''}><span>${h('d_range_' + n)}</span></label>`).join('')}</fieldset><label class="switch" id="demo" hidden><input type="checkbox" ${sample ? 'checked' : ''}>${h('a_example')}</label><button class="btn small line" id="save">${h('a_csv')}</button></div>
    <p class="example" id="example" role="status" hidden>${h('a_example_on')}</p>
    <section class="live"><h2>${h('a_live')}</h2><ul>${LIVE.map(k => `<li class="${k}"><b data-live="${k}">–</b><span>${h('d_live_' + k)}</span></li>`).join('')}</ul></section>
    <ul id="tiles"></ul><p class="fine compare">${h('a_compare')}</p><div id="charts"></div>`;
  $$('[name=range]', el).forEach(r => r.onchange = () => { range = localStorage.deskRange = Number(r.value); load(); });
  $('#demo input').onchange = e => { sample = e.target.checked; sessionStorage.deskSample = sample ? '1' : ''; load(); };
  $('#save').onclick = () => { if (!data) return; const keys = ['vip', 'gems', 'joined', 'approved', 'active', 'calls', 'seconds', 'peak', 'reports', 'paused', 'spent']; csv(`orkali${sample ? '-example' : ''}-${data.days[0].day}-${data.days.at(-1).day}.csv`, [[t('a_date'), `${t('vip_h')} (DT)`, `${t('gems_h')} (DT)`, ...['joined', 'approved', 'active', 'calls', 'talk', 'peak', 'reports', 'paused', 'spent'].map(k => t('d_kpi_' + k))], ...data.days.map(d => [d.day, ...keys.map(k => (['vip', 'gems'].includes(k) ? (d[k] / 1000).toFixed(1).replace('.', ',') : d[k]))])]); };
  if (latest) tick(latest); load();
}
export function tick(now) { latest = now; if (!root?.isConnected || !$('#demo')) return; $('#demo').hidden = !now.demo; if (!now.demo && sample) { sample = false; load(); } for (const b of $$('[data-live]', root)) b.textContent = num(now[b.dataset.live]); }
export const close = () => { clearTimeout(timer); turn++; quiet(); };
