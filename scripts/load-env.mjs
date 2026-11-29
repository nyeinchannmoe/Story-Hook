/**
 * Loads Vite-style .env files into process.env for Node build/verify scripts.
 * Does not override variables already set in the environment.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function parseEnvFile(contents) {
  const values = {};
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(
      /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/,
    );
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[match[1]] = value;
  }
  return values;
}

export function loadLocalEnv(rootDir) {
  const mode = process.env.NODE_ENV === 'production' ? 'production' : 'development';
  const files = [
    '.env',
    `.env.${mode}`,
    '.env.local',
    `.env.${mode}.local`,
  ];

  for (const file of files) {
    const path = join(rootDir, file);
    if (!existsSync(path)) continue;
    const parsed = parseEnvFile(readFileSync(path, 'utf8'));
    for (const [key, value] of Object.entries(parsed)) {
      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
}
