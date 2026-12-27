// Opens an account again that was closed as under 18 by mistake: node tools/reopen.mjs person@example.com
// Instead of the email, the account number works too (the person sees it on the page that says the account is closed).
// The person then gives the birth date again and does the whole 18+ check once more. Orkali may keep running.
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { DATA } from '../lib/config.js';
const who = String(process.argv[2] ?? '').trim().toLowerCase(), db = new DatabaseSync(path.join(DATA, 'orka.db')); db.exec('PRAGMA busy_timeout=5000');
const found = who.length < 8 ? [] : db.prepare("SELECT id FROM users WHERE status='underage' AND (email=?1 OR substr(id,1,8)=?1)").all(who);
if (found.length !== 1) { console.error(found.length ? 'More than one closed account fits. Use the email.' : 'No closed account fits. Check the email or the account number.'); process.exitCode = 1; }
else { db.prepare("UPDATE users SET status='new', note='recheck', dob=NULL WHERE id=?").run(found[0].id); console.log('Open again. The person can now give the birth date and do the 18+ check.'); }
db.close();
