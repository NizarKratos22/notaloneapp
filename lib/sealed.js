// Selfies are never written down as they are: only with the admin key can they be opened again.
import { randomBytes, hkdfSync, createCipheriv, createDecipheriv } from 'node:crypto';
import { ADMIN_KEY } from './store.js';
import { HEAD } from './pictures.js';

const lock = Buffer.from(hkdfSync('sha256', ADMIN_KEY, '', 'orka selfies', 32));
export const hide = image => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', lock, iv); return Buffer.concat([iv, c.update(Buffer.from(image.slice(HEAD.length), 'base64')), c.final(), c.getAuthTag()]).toString('base64'); };
export const show = text => { const b = Buffer.from(text, 'base64'), d = createDecipheriv('aes-256-gcm', lock, b.subarray(0, 12)); d.setAuthTag(b.subarray(-16)); return HEAD + Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString('base64'); };
