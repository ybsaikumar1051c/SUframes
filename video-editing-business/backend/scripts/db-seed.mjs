import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { connect, repoDir } from './_env.mjs';

const file = resolve(repoDir, 'database', 'seed.sql');
if (!existsSync(file)) {
  console.error('Seed file not found:', file);
  process.exit(1);
}
const sql = connect();
try {
  await sql.unsafe(readFileSync(file, 'utf8'));
  console.log('Seed data applied:', file);
} catch (e) {
  console.error('db:seed failed:', e.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
