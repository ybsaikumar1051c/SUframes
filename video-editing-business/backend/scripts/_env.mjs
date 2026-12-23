// Shared helper for Node scripts: resolve DATABASE_URL from env or backend/.dev.vars
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import postgres from 'postgres';

export const backendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const repoDir = resolve(backendDir, '..');

export function loadDevVars() {
  const file = resolve(backendDir, '.dev.vars');
  const out = {};
  if (!existsSync(file)) return out;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[m[1]] = v;
  }
  return out;
}

export function getDatabaseUrl() {
  const url = process.env.DATABASE_URL || loadDevVars().DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL not found. Set it in the environment or in backend/.dev.vars');
    process.exit(1);
  }
  return url;
}

export function connect() {
  return postgres(getDatabaseUrl(), { max: 1, onnotice: () => {}, connect_timeout: 15 });
}
