import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { mkdir, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

// Each invocation owns its schema and storage directory, including failed tests.
const url = new URL(process.env.DATABASE_URL);
if (!['localhost', '127.0.0.1', 'db'].includes(url.hostname) || process.env.NODE_ENV === 'production') {
  throw new Error('Run the integration tests against a local development PostgreSQL instance.');
}
const schema = 'vcraft_test_' + randomUUID().replaceAll('-', '');
const storageDir = path.resolve('.data', schema);
const admin = new PrismaClient();
url.searchParams.set('schema', schema);
const e2e = process.argv[2] === 'browser';
const env = { ...process.env, DATABASE_URL: url.href, STORAGE_DIR: storageDir, DEMO_SEED: 'true',
  APP_URL: 'http://localhost:3017', BETTER_AUTH_URL: 'http://localhost:3017', VCRAFT_TEST_BUILD: '1' };
function run(script, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { env, stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(new Error('Command failed with exit code ' + code)));
  });
}
try {
  await mkdir(storageDir, { recursive: true });
  await run('node_modules/prisma/build/index.js', ['migrate', 'deploy']);
  await run('node_modules/tsx/dist/cli.mjs', ['prisma/seed.ts']);
  if (e2e) await run('node_modules/@playwright/test/cli.js', ['test', ...process.argv.slice(3)]);
  else await run('node_modules/vitest/vitest.mjs', ['run', ...process.argv.slice(3)]);
} finally {
  await admin.$executeRawUnsafe('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE');
  await admin.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
}
