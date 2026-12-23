import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { connect, repoDir } from './_env.mjs';

const sql = connect();
try {
  const file = resolve(repoDir, 'database', 'schema.sql');
  await sql.unsafe(readFileSync(file, 'utf8'));
  console.log('Schema applied:', file);
} catch (e) {
  console.error('db:init failed:', e.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
