// Made-up numbers for demo mode, so that the desk can be seen full before anyone has joined. The page says so in big letters, and outside demo mode nobody can ask for them.
import { plus, totalsOf } from './desk.js';

export function example(size, today) {
  let seed = 7; const dice = () => (seed = (seed * 48271) % 2147483647) / 2147483647, about = n => Math.round(n * (.75 + dice() * .5));
  const days = Array.from({ length: size * 2 }, (_, i) => {
    const day = plus(today, i + 1 - size * 2), late = [5, 6].includes(new Date(day).getUTCDay()) ? 1.45 : 1, grown = (.35 + .65 * (i + 1) / (size * 2)) * late; // busier on Friday and Saturday, and growing
    const calls = about(310 * grown), approved = about(24 * grown), checks = approved + about(6 * grown);
    return { day, joined: about(46 * grown), approved, active: about(120 * grown), calls, seconds: calls * about(170), reports: about(5 * grown), paused: about(1.4 * grown), spent: about(420 * grown), peak: about(34 * grown), checks, check_seconds: checks * about(260), vip: about(5 * grown) * 9000 + about(2 * grown) * 25000, gems: about(8 * grown) * 3000 + about(2 * grown) * 9000 };
  });
  const here = days.slice(size), prev = days.slice(0, size), n = here.reduce((a, d) => a + d.joined, 0), part = x => Math.round(n * x);
  return {
    days: here, hours: [92, 61, 38, 17, 8, 4, 5, 9, 14, 18, 22, 27, 33, 31, 28, 30, 36, 44, 57, 71, 88, 112, 131, 124].map(h => Math.round(h * n / 300)),
    total: { ...totalsOf(here), buyers: part(.09) }, prev: { ...totalsOf(prev), buyers: part(.06) },
    steps: [['joined', 1], ['adult', .94], ['photo', .71], ['approved', .55], ['met', .49], ['bought', .09]].map(([step, x]) => ({ step, n: part(x) })), crowd: part(.55),
    gender: { f: part(.17), m: part(.34), x: part(.04) }, langs: { Derja: part(.5), 'Français': part(.36), English: part(.21), 'العربية': part(.18), Italiano: part(.06), Deutsch: part(.03) }, ages: { '18-24': part(.27), '25-34': part(.19), '35-44': part(.06), '45+': part(.03) },
    reasons: { nudity: part(.04), harassment: part(.03), fake: part(.02), underage: part(.012), scam: part(.008), other: part(.006) },
    sold: [['vip_week', .042, 9000], ['vip_month', .017, 25000], ['gems_s', .067, 3000], ['gems_m', .017, 9000]].map(([product, x, price]) => ({ product, n: part(x), money: part(x) * price })),
  };
}
