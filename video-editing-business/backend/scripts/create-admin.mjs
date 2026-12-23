// Usage: npm run create-admin -- --email admin@example.com --password "StrongPass123" [--name "Admin"]
import { webcrypto } from 'node:crypto';
import { connect } from './_env.mjs';

const cryptoImpl = globalThis.crypto?.subtle ? globalThis.crypto : webcrypto;

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  if (i !== -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--')) return process.argv[i + 1];
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  return eq ? eq.slice(name.length + 3) : undefined;
}

// Same format as src/lib/security.js: pbkdf2$100000$<salt_b64>$<hash_b64>
async function hashPassword(password) {
  const salt = cryptoImpl.getRandomValues(new Uint8Array(16));
  const key = await cryptoImpl.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await cryptoImpl.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256);
  return `pbkdf2$100000$${Buffer.from(salt).toString('base64')}$${Buffer.from(bits).toString('base64')}`;
}

const email = (arg('email') || '').trim().toLowerCase();
const password = arg('password') || '';
const name = arg('name') || 'Admin';

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Provide a valid --email');
  process.exit(1);
}
if (password.length < 8) {
  console.error('--password must be at least 8 characters');
  process.exit(1);
}

const sql = connect();
try {
  const hash = await hashPassword(password);
  const [row] = await sql`
    INSERT INTO admins (email, password_hash, name, is_active)
    VALUES (${email}, ${hash}, ${name}, TRUE)
    ON CONFLICT (email) DO UPDATE SET
      password_hash = EXCLUDED.password_hash,
      name = EXCLUDED.name,
      is_active = TRUE,
      token_version = admins.token_version + 1,
      reset_token_hash = NULL,
      reset_token_expires = NULL
    RETURNING id, email`;
  console.log(`Admin ready: #${row.id} ${row.email}`);
} catch (e) {
  console.error('create-admin failed:', e.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
