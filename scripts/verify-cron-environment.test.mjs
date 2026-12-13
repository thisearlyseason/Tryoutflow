import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cronProblems } from './verify-cron-environment.mjs';

const fixture = {
  CRON_SECRET: 'c'.repeat(40),
  JOB_PROCESSOR_CRON_SECRET: 'j'.repeat(40),
  NEXT_PUBLIC_SUPABASE_URL: 'https://synthetic.example.org',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'synthetic',
  SUPABASE_SERVICE_ROLE_KEY: 'synthetic-service',
  PUBLIC_REGISTRATION_RATE_LIMIT_SECRET: 'r'.repeat(32),
  RESEND_API_KEY: 'e'.repeat(32),
  RESEND_FROM_EMAIL: 'sender@example.org',
};

test('template covers scheduler and runtime dependencies', () => {
  const template = readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
  assert.deepEqual(cronProblems(fixture), []);
  for (const key of Object.keys(fixture)) {
    assert.match(template, new RegExp('^' + key + '=', 'm'));
    assert.ok(cronProblems({ ...fixture, [key]: '' }).includes(key));
  }
});

test('rejects shared, exposed and malformed credentials', () => {
  for (const change of [
    { CRON_SECRET: fixture.JOB_PROCESSOR_CRON_SECRET },
    { NEXT_PUBLIC_CRON_SECRET: 'other' },
    { NEXT_PUBLIC_OTHER: fixture.JOB_PROCESSOR_CRON_SECRET },
    { CRON_SECRET: ' trailing ' },
    { JOB_PROCESSOR_CRON_SECRET: 'short' },
  ])
    assert.ok(cronProblems({ ...fixture, ...change }).length);
});

test('CLI fails without printing private values', () => {
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL('./verify-cron-environment.mjs', import.meta.url))],
    {
      env: { ...fixture, RESEND_FROM_EMAIL: 'private-invalid-email' },
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /RESEND_FROM_EMAIL/u);
  assert.doesNotMatch(
    result.stdout + result.stderr,
    /private-invalid-email|synthetic-service|cccccc/u,
  );
});
