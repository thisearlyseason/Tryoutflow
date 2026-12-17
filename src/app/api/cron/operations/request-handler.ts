import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

const sample = z
  .object({
    issues: z
      .object({
        jobs: z.boolean(),
        communications: z.boolean(),
        integrations: z.boolean(),
        sync: z.boolean(),
        webhooks: z.boolean(),
        backlog: z.boolean(),
        late: z.boolean(),
      })
      .strict(),
    expired: z.number().int().nonnegative(),
    enabled: z.boolean(),
    hold: z.boolean(),
  })
  .strict();

type Monitor = {
  secret: string | undefined;
  inspect: () => Promise<unknown>;
  notify?: (text: string, key: string) => Promise<void>;
  now: Date;
};

const hash = (value: string) => createHash('sha256').update(value).digest();
const respond = (status: number, ok: boolean) =>
  Response.json({ ok }, { status, headers: { 'cache-control': 'no-store' } });

export async function runMonitor(request: Request, dependencies: Monitor) {
  const { secret, inspect, notify, now } = dependencies;
  if (
    !secret ||
    !timingSafeEqual(hash(request.headers.get('authorization') ?? ''), hash('Bearer ' + secret))
  )
    return respond(401, false);
  const issues: string[] = [];
  try {
    const result = sample.parse(await inspect());
    for (const [name, active] of Object.entries(result.issues)) if (active) issues.push(name);
    if (!result.enabled) issues.push('expiry disabled');
  } catch {
    issues.push('monitor unavailable');
  }
  if (!issues.length) return respond(200, true);
  if (notify) {
    // Identical body and provider idempotency key for repeat observations in an hour.
    const hour = now.toISOString().slice(0, 13);
    const message = [
      'TryoutFlow production monitoring',
      hour + ':00 UTC',
      ...issues.sort(),
      'Review https://www.tryout.agency/platform/health',
    ].join('\n');
    try {
      await notify(message, 'ops-' + hash(message).toString('hex'));
    } catch {
      return respond(502, false);
    }
  }
  return respond(503, false);
}
