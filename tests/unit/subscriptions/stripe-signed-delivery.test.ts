// @vitest-environment node
import { createHmac, randomUUID } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/webhooks/billing/stripe/route';

const { rpc, retrieve } = vi.hoisted(() => ({ rpc: vi.fn(), retrieve: vi.fn() }));
vi.mock('@/infrastructure/supabase/admin', () => ({
  createAdminSupabaseClient: () => ({ rpc }),
}));
vi.mock('stripe', async (importOriginal) => {
  const { default: Stripe } = await importOriginal<typeof import('stripe')>();
  return {
    default: class extends Stripe {
      constructor(key: string) {
        super(key);
        Object.assign(this.checkout.sessions, { retrieve });
      }
    },
  };
});

const secret = randomUUID();
const intent = randomUUID();
const now = Math.floor(Date.now() / 1000);
const body = JSON.stringify({
  id: 'evt_delivery',
  type: 'checkout.session.completed',
  created: now,
  livemode: false,
  data: { object: { id: 'cs_delivery' } },
});
function deliver(payload = body) {
  const signature = createHmac('sha256', secret)
    .update(now + '.' + body)
    .digest('hex');
  return POST(
    new Request('https://tryoutflow.test/api/webhooks/billing/stripe', {
      method: 'POST',
      body: payload,
      headers: { 'stripe-signature': 't=' + now + ',v1=' + signature },
    }),
  );
}
const session = {
  metadata: {
    billing_version: '2',
    billing_intent_id: intent,
    purchaser_id: randomUUID(),
    tax_protocol: 'managed_v1',
    managed_seller_country: 'CA',
  },
  managed_payments: { enabled: true },
  customer_details: { address: { country: 'CA' } },
  automatic_tax: { enabled: true, status: 'complete' },
  mode: 'payment',
  payment_status: 'paid',
  livemode: false,
  customer: 'cus_delivery',
  line_items: { data: [{ price: { id: 'price_once' } }], has_more: false },
  payment_intent: {
    id: 'pi_delivery',
    status: 'succeeded',
    created: now,
    latest_charge: { id: 'ch_delivery', refunded: false, disputed: false },
  },
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('STRIPE_BILLING_WEBHOOK_SECRET', secret);
  vi.stubEnv('STRIPE_SECRET_KEY', 'rk_test_fixture');
  vi.stubEnv('STRIPE_PRICE_SINGLE_TRYOUT_PRO', 'price_once');
  vi.stubEnv('BILLING_ENVIRONMENT', 'sandbox');
  let processed = false;
  rpc.mockImplementation(async (name, args) => {
    if (name === 'apply_billing_snapshot') return { data: 'applied' };
    if (name !== 'record_billing_delivery') throw new Error('Unexpected RPC');
    if (args.p_success === true) processed = true;
    return { data: processed ? 'processed' : args.p_success === false ? 'failed' : 'process' };
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
it('rejects changed signed bytes before reserving a delivery', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  expect((await deliver(body + ' ')).status).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
});
it.each([null, 'ch_delivery'])(
  'retries incomplete charge %s and applies a signed purchase once',
  async (charge) => {
    retrieve
      .mockResolvedValueOnce({
        ...session,
        payment_intent: { ...session.payment_intent, latest_charge: charge },
      })
      .mockResolvedValue(session);
    expect((await deliver()).status).toBe(503);
    expect(rpc).toHaveBeenLastCalledWith(
      'record_billing_delivery',
      expect.objectContaining({ p_success: false }),
    );
    expect(await (await deliver()).json()).toEqual({ outcome: 'applied' });
    expect(await (await deliver()).json()).toEqual({ outcome: 'replayed' });
    expect(retrieve).toHaveBeenCalledTimes(2);
    const applications = rpc.mock.calls.filter(([name]) => name === 'apply_billing_snapshot');
    expect(applications).toHaveLength(1);
    expect(applications[0]?.[1]).toMatchObject({
      p_intent_id: intent,
      p_snapshot: {
        provider_contract_id: 'pi_delivery',
        status: 'active',
        product_key: 'single_tryout_pro',
      },
    });
  },
);
it('rejects a partial line item list before granting access', async () => {
  retrieve.mockResolvedValue({ ...session, line_items: { ...session.line_items, has_more: true } });
  expect((await deliver()).status).toBe(503);
  expect(rpc).not.toHaveBeenCalledWith('apply_billing_snapshot', expect.anything());
});
