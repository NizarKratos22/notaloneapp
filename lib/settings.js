// Prices and gifts that the team changes on the desk. They are kept in the database and win over config.js and the settings file.
import { PRODUCTS, COST, WELCOME_GEMS, FREE_MATCHES, tune } from './config.js';
import { q, tx, Fail, events, logged } from './store.js';

// name -> [the value in use, how to change it, lowest, highest, step]
const KEYS = {
  ...Object.fromEntries(Object.keys(PRODUCTS).map(id => ['price_' + id, [() => PRODUCTS[id].price, v => { PRODUCTS[id].price = v; }, 500, 1e6, 100]])), // millimes: 0.5 to 1000 DT, to the nearest 0.1
  ...Object.fromEntries(Object.keys(COST).map(k => ['cost_' + k, [() => COST[k], v => { COST[k] = v; }, 1, 500, 1]])),
  welcome: [() => WELCOME_GEMS, v => tune({ welcome: v }), 0, 1000, 1],
  free: [() => FREE_MATCHES, v => tune({ free: v }), 0, 1000, 1],
};
const fits = (k, v) => Object.hasOwn(KEYS, k) && Number.isInteger(v) && v >= KEYS[k][2] && v <= KEYS[k][3] && v % KEYS[k][4] === 0;
const first = Object.fromEntries(Object.entries(KEYS).map(([k, [read]]) => [k, read()]));
for (const { key, value } of q('SELECT key,value FROM settings').all()) if (fits(key, Number(value))) KEYS[key][1](Number(value));

export const settings = () => ({
  now: Object.fromEntries(Object.entries(KEYS).map(([k, [read, , min, max, step]]) => [k, { value: read(), first: first[k], min, max, step }])),
  log: q("SELECT at,what,detail FROM desk_log WHERE what='setting' ORDER BY id DESC LIMIT 20").all().map(({ at, detail }) => { const [key, from, to] = detail.split(' '); return { at, key, from: Number(from), to: Number(to) }; }),
});
export function change(wanted) {
  const list = Object.entries(wanted); if (!list.length || !list.every(([k, v]) => fits(k, v))) throw new Fail(400, 'amount');
  tx(() => { for (const [k, v] of list) if (v !== KEYS[k][0]()) { q('INSERT OR REPLACE INTO settings VALUES(?,?)').run(k, String(v)); logged('setting', null, `${k} ${KEYS[k][0]()} ${v}`); } });
  for (const [k, v] of list) KEYS[k][1](v);
  events.emit('config'); return settings();
}
