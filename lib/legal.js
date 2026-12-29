// The three pages about rules, privacy and purchases. The texts live in legal-rules.js, legal-privacy.js and legal-sales.js;
// this file fills in the numbers and names, and leaves out what is not true with the settings in use.
import { DEMO, RELAY, CAN_RELAY, TURN_KEY, AWS_ID, AWS_REGION, ICE, SELLER, SELLER_READY, TERMS_VERSION, LINE_MINUTES, TEXTS_CHECKED, HOSTED_BY, INPDP_NUMBER, PRODUCTS, COST, WELCOME_GEMS, FREE_MATCHES, FAIR_SECONDS, RECENT_DAYS, SELFIE_DAYS, REPORTS_TO_SUSPEND } from './config.js';
import { gatewayNames } from './gateways.js';
import { LOCALES, TEXT, escHtml, price } from './pages.js';
import rules from './legal-rules.js';
import privacy from './legal-privacy.js';
import sales from './legal-sales.js';

export const DOCS = { rules, privacy, sales };
// Numbers that are not settings. The first five are fixed inside signin.js, server.js, store.js and shop.js (test/legal.test.js compares them), backupDays is what the README asks the owner to do, the last two are in law 2000-83, article 30.
export const FACTS = { sessionDays: 30, langDays: 365, tripMinutes: 15, ipMinutes: 70, checkHours: 3, backupDays: 30, withdrawDays: 10, refundDays: 10 };
// What is true right now. A sentence marked `if` shows only while its word is true, or false when it starts with "!".
const now = () => ({ draft: DEMO || !SELLER_READY || !TEXTS_CHECKED, seller: SELLER_READY, host: !!HOSTED_BY, declared: !!INPDP_NUMBER, relay: RELAY, cloud: !!TURN_KEY, amazon: !!AWS_ID, helper: !RELAY && CAN_RELAY, finder: !RELAY && !CAN_RELAY && ICE.length > 0, test: gatewayNames[0] === 'demo', off: !gatewayNames.length, gift: WELCOME_GEMS > 0, limit: FREE_MATCHES > 0 });
const isNow = x => !x.if || (x.if[0] === '!' ? !now()[x.if.slice(1)] : now()[x.if]);

const link = (href, text) => `<a href="${escHtml(href)}"><bdi>${escHtml(text)}</bdi></a>`, call = n => link('tel:' + n.replace(/[^+\d]/g, ''), n);
// The country of Amazon's service, in the language of the page. A region that is not in the list is named as Amazon names it.
const LANDS = { 'eu-west-1': 'IE', 'eu-west-2': 'GB', 'eu-central-1': 'DE', 'ca-central-1': 'CA', 'us-east-1': 'US', 'us-east-2': 'US', 'us-west-1': 'US', 'us-west-2': 'US' };
const land = l => (LANDS[AWS_REGION] ? new Intl.DisplayNames([LOCALES[l].tag], { type: 'region' }).of(LANDS[AWS_REGION]) : `<bdi>${escHtml(AWS_REGION)}</bdi>`);
const words = l => ({
  aws: land(l),
  ...FACTS, recentDays: RECENT_DAYS, lineMinutes: LINE_MINUTES, selfieDays: SELFIE_DAYS, reports: REPORTS_TO_SUSPEND, welcome: WELCOME_GEMS, free: FREE_MATCHES, fair: FAIR_SECONDS, c_gender: COST.gender, c_lang: COST.lang, c_interest: COST.interest, c_message: COST.message,
  host: `<bdi>${escHtml(HOSTED_BY)}</bdi>`, inpdp: `<bdi>${escHtml(INPDP_NUMBER)}</bdi>`,
  mail: link('mailto:' + SELLER.email, SELLER.email), phone: call(SELLER.phone), police: call('197'), guard: call('193'), iwf: link('https://report.iwf.org.uk/tn', 'report.iwf.org.uk/tn'),
});
const day = l => { const d = new Date(TERMS_VERSION); return isNaN(d) ? TERMS_VERSION : d.toLocaleDateString({ fr: 'fr-TN', en: 'en-GB' }[l] ?? 'ar-TN', { dateStyle: 'long', timeZone: 'UTC' }).replace(/^1 (?=\p{L})/u, l === 'fr' ? '1er ' : '1 '); };

export function doc(name, l) {
  const { tone, title, lead, sections } = DOCS[name], text = TEXT[l];
  const fill = { ...words(l), ...Object.fromEntries(sections.map((s, i) => [s.id, `<a href="#${s.id}">${i + 1}</a>`])), rules: `<a href="/${l}/rules">${escHtml(text.rules)}</a>` };
  const say = x => escHtml(x[l]).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/\{(ui_)?(\w+)\}/g, (all, ui, k) => {
    const v = ui ? text[k] : fill[k]; if (v === undefined) throw new Error(`Missing ${name}.${l} ${all}`); return ui ? `<b>${escHtml(v)}</b>` : v;
  }).replace(/(\d) /g, '$1\u00a0').replace(/ ([:?!])/g, '\u00a0$1').replace(/e-mail/g, 'e-\u2060mail'); // a line never ends between 14 and days, before a French ? or inside e-mail
  const parts = {
    seller: () => `<address>${[SELLER.name, SELLER.address].map(x => `<bdi>${escHtml(x)}</bdi>`).join('<br>')}<br>${fill.phone}<br>${fill.mail}${SELLER.number ? '<br>' + escHtml(text.doc_number.replace('{n}', SELLER.number)) : ''}</address>`,
    prices: () => `<ul class="prices">${Object.entries(PRODUCTS).map(([id, p]) => `<li><span>${escHtml(text['pr_' + id])}</span><b>${escHtml(price(l, p.price))}</b></li>`).join('')}</ul>`,
  };
  const items = list => list.filter(isNow).map(x => `<li>${say(x)}</li>`).join('');
  const block = b => b.part ? parts[b.part]() : b.steps ? `<ol class="steps">${items(b.steps)}</ol>` : b.list ? `<ul${b.no ? ' class="no"' : ''}>${items(b.list)}</ul>`
    : b.rows ? b.rows.filter(isNow).map(r => `<h3>${say(r.h)}</h3><p>${say(r.p)}</p><p class="until">${say(r.until)}</p>`).join('') : `<p${b.loud ? ' class="loud"' : ''}>${say(b)}</p>`;
  return {
    PAGE: name, TONE: tone, DOC_TITLE: say(title), DOC_LEAD: say(lead), DOC_DATE: escHtml(text.doc_date.replace('{date}', day(l))),
    DOC_DRAFT: now().draft ? `<p class="draft" role="note">${escHtml(text.doc_draft)}</p>` : '',
    DOC_LIST: sections.map(s => `<li><a href="#${s.id}"><span>${say(s.h)}</span></a></li>`).join(''),
    DOC_BODY: sections.map((s, i) => `<section id="${s.id}"><h2><i>${i + 1}</i><span>${say(s.h)}</span></h2>${s.body.filter(isNow).map(block).join('')}</section>`).join('\n'),
    DOC_MORE: Object.keys(DOCS).filter(k => k !== name).map(k => `<a href="/${l}/${k}" data-tone="${DOCS[k].tone}"><span>${escHtml(DOCS[k].title[l])}</span></a>`).join(''),
  };
}
