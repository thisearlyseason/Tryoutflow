import { it, expect, vi } from 'vitest';
import { runMonitor } from '../../../src/app/api/cron/operations/request-handler';
const secret = 'synthetic-credential';
const request = new Request('https://example.invalid/api/cron/operations', {
  headers: { authorization: 'Bearer ' + secret },
});
const now = new Date('2026-12-17T08:10:00Z');
const clean = {
  issues: {
    jobs: false,
    communications: false,
    integrations: false,
    sync: false,
    webhooks: false,
    backlog: false,
    late: false,
  },
  hold: false,
  enabled: true,
  expired: 0,
};

it('does no work for missing or invalid scheduler authorization', async () => {
  const inspect = vi.fn();
  const notify = vi.fn();
  for (const value of [undefined, 'incorrect', '']) {
    expect((await runMonitor(request, { secret: value, inspect, notify, now })).status).toBe(401);
  }
  expect(inspect).not.toHaveBeenCalled();
  expect(notify).not.toHaveBeenCalled();
});
it('reports only coarse success even under a legal hold', async () => {
  const notify = vi.fn();
  const response = await runMonitor(request, {
    secret,
    inspect: async () => ({ ...clean, hold: true }),
    notify,
    now,
  });
  expect(await response.json()).toEqual({ ok: true });
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(notify).not.toHaveBeenCalled();
});
it.each(Object.keys(clean.issues))('deduplicates %s alerts within the UTC hour', async (name) => {
  const notify = vi.fn();
  const inspect = async () => ({ ...clean, issues: { ...clean.issues, [name]: true } });
  for (const minute of [10, 25, 70]) {
    const time = new Date(now);
    time.setUTCMinutes(minute);
    const response = await runMonitor(request, { secret, inspect, notify, now: time });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false });
  }
  expect(notify).toHaveBeenCalledTimes(3);
  expect(notify.mock.calls[0]?.[0]).toContain(name);
  expect(notify.mock.calls[0]).toEqual(notify.mock.calls[1]);
  expect(notify.mock.calls[0]?.[1]).not.toEqual(notify.mock.calls[2]?.[1]);
});
it('rejects partial or unexpected data and never forwards raw diagnostics', async () => {
  const notify = vi.fn();
  for (const inspect of [
    async () => null,
    async () => ({ ...clean, issues: {} }),
    async () => ({ ...clean, customer: 'private' }),
    async () => {
      throw Error('private');
    },
  ]) {
    expect((await runMonitor(request, { secret, inspect, notify, now })).status).toBe(503);
  }
  expect(JSON.stringify(notify.mock.calls)).not.toContain('private');
  expect(notify).toHaveBeenCalledTimes(4);
});
it('keeps failed delivery and paused expiry visible', async () => {
  const inspect = async () => ({ ...clean, enabled: false });
  expect((await runMonitor(request, { secret, inspect, now })).status).toBe(503);
  expect(
    (
      await runMonitor(request, {
        secret,
        inspect,
        now,
        notify: async () => {
          throw Error('sensitive');
        },
      })
    ).status,
  ).toBe(502);
});
