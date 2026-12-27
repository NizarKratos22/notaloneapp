// Adds or changes interface texts in all four languages at once. node tools/texts.mjs new-texts.json
// The file holds { "key": { "en": "...", "fr": "...", "ar": "...", "tn": "..." } }. A key set to null is removed everywhere.
import { readFileSync, writeFileSync } from 'node:fs';
const add = JSON.parse(readFileSync(process.argv[2], 'utf8')), langs = ['en', 'fr', 'ar', 'tn'], vars = s => (s.match(/\{\w+\}/g) ?? []).sort().join();
for (const [k, v] of Object.entries(add)) {
  if (v === null) continue; if (langs.some(l => !v[l]?.trim())) throw new Error(`${k}: a language is missing`); if (new Set(langs.map(l => vars(v[l]))).size > 1) throw new Error(`${k}: the {variables} differ between languages`);
}
for (const l of langs) {
  const p = new URL(`../public/i18n/${l}.json`, import.meta.url), o = JSON.parse(readFileSync(p, 'utf8'));
  for (const [k, v] of Object.entries(add)) { if (v === null) delete o[k]; else o[k] = v[l]; }
  writeFileSync(p, '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
}
console.log(Object.keys(add).length, 'texts written');
