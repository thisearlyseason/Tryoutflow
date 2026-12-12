import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadEventOperations } from '@/modules/talent/application/event-operations';
import { loadTalent } from '@/modules/talent/application/workspace';

const mocks = vi.hoisted(() => ({ context: vi.fn(), access: vi.fn() }));
vi.mock('@/modules/organizations/application/current-organization', () => ({
  requireCurrentOrganization: mocks.context,
}));
vi.mock('@/modules/subscriptions/application/billing-service', () => ({
  getEffectiveEntitlements: mocks.access,
}));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw Error('Not found');
  },
  redirect: () => {
    throw Error('Redirect');
  },
}));

type RecordRow = Record<string, string | number>;
function fixture(role = 'owner', grant = true, unavailable?: string) {
  const tables: Record<string, RecordRow[]> = {
    athletes: Array.from({ length: 2400 }, (_, i) => ({
      id: String(i).padStart(4, '0'),
      organization_id: 'club',
      given_name: 'Alex',
      family_name: 'Smith',
      birth_date: '2010-01-01',
    })),
    tryouts: [
      { id: 'a', name: 'Fall', organization_id: 'club' },
      { id: 'b', name: 'Spring', organization_id: 'club' },
      { id: 'foreign', name: 'Private', organization_id: 'other' },
    ],
    performance_results: Array.from({ length: 3600 }, (_, i) => ({
      id: String(i),
      organization_id: 'club',
      value: i,
    })),
    event_notices: [
      {
        id: 'n',
        organization_id: 'club',
        tryout_id: 'a',
        title: 'Rink 1',
        body: 'Arrive early',
        category: 'arrival',
        status: 'published',
        version: 1,
      },
      { id: 'other', organization_id: 'club', tryout_id: 'b' },
    ],
    event_fees: [
      {
        id: 'f',
        organization_id: 'club',
        tryout_id: 'a',
        athlete_id: '2399',
        description: 'Fee',
        currency: 'CAD',
        amount_cents: 4000,
        paid_cents: 500,
        refunded_cents: 0,
        waived_cents: 0,
        due_on: '2026-12-01',
        reference: 'R1',
        note: 'Offline',
        version: 2,
      },
    ],
  };
  const reads: string[] = [];
  let bytes = 0;
  function from(table: string) {
    let fields = '*',
      start = 0,
      end = 999;
    const where: [string, string][] = [];
    function execute(single: boolean) {
      reads.push(table);
      if (table === unavailable) return { data: null, error: { message: 'Unavailable' } };
      const rows = (tables[table] ?? [])
        .filter((row) => where.every(([k, v]) => row[k] === v))
        .slice(start, end + 1)
        .map((row) =>
          fields === '*' ? row : Object.fromEntries(fields.split(',').map((k) => [k, row[k]])),
        );
      const data = single ? (rows[0] ?? null) : rows;
      bytes += Buffer.byteLength(JSON.stringify(data));
      return { data, error: null };
    }
    const builder = {
      select(s: string) {
        fields = s;
        return builder;
      },
      eq(k: string, v: string) {
        where.push([k, v]);
        return builder;
      },
      order() {
        return builder;
      },
      range(a: number, b: number) {
        start = a;
        end = b;
        return builder;
      },
      maybeSingle() {
        return Promise.resolve(execute(true));
      },
      list() {
        return execute(false);
      },
      then(resolve: (v: unknown) => void) {
        resolve(execute(false));
      },
    };
    return builder;
  }
  const rpc = async (name: string) => {
    if (name === 'can_use_talent') return { data: grant, error: null };
    reads.push(name);
    bytes += 2;
    return { data: [], error: null };
  };
  const client = { from, rpc };
  mocks.context.mockResolvedValue({
    client,
    organization: { id: 'club' },
    authorization: { organizationRole: role },
  });
  return { client, tables, reads, stats: () => ({ queries: reads.length, bytes }) };
}
afterEach(() => vi.unstubAllEnvs());
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv('BILLING_ENVIRONMENT', '');
});
it('preserves the authorized data while dropping unrelated reads and columns', async () => {
  const before = fixture();
  const broad = await loadTalent('club');
  const oldNotices = await before.client
    .from('event_notices')
    .select('*')
    .eq('organization_id', 'club')
    .eq('tryout_id', 'a')
    .range(0, 999)
    .list();
  const oldFee = await before.client
    .from('event_fees')
    .select('*')
    .eq('organization_id', 'club')
    .eq('tryout_id', 'a')
    .range(0, 999)
    .list();
  const after = fixture();
  const result = await loadEventOperations('club', 'a');
  expect(result.athletes).toEqual(
    broad.athletes.map(({ id, given_name, family_name }) => ({ id, given_name, family_name })),
  );
  expect(result.event).toEqual(broad.tryouts.find((t) => t.id === 'a'));
  expect(oldNotices.data).toMatchObject(result.notices);
  expect(oldFee.data).toMatchObject(result.fees);
  expect([...after.reads].sort()).toEqual([
    'athletes',
    'athletes',
    'athletes',
    'event_fees',
    'event_notices',
    'tryouts',
  ]);
  expect(before.stats().queries).toBe(16);
  expect(after.stats().bytes).toBeLessThan(before.stats().bytes);
  console.info('Synthetic event operations reads and JSON bytes', before.stats(), after.stats());
});
it.each([
  ['member', true],
  ['administrator', false],
])('checks role and existing grant before event data (%s, %s)', async (role, grant) => {
  const f = fixture(role as string, grant as boolean);
  await expect(loadEventOperations('club', 'a')).rejects.toThrow('Not found');
  expect(f.reads).toEqual([]);
});
it('does not read athlete or fee data for another organization’s event', async () => {
  const f = fixture('administrator');
  await expect(loadEventOperations('club', 'foreign')).rejects.toThrow('Not found');
  expect(f.reads).toEqual(['tryouts']);
});
it('includes later fee pages without mixing events', async () => {
  const f = fixture();
  const fee = f.tables.event_fees![0]!;
  f.tables.event_fees = Array.from({ length: 1002 }, (_, i) => ({
    ...fee,
    id: String(i),
    tryout_id: i === 1001 ? 'b' : 'a',
  }));
  const { fees } = await loadEventOperations('club', 'a');
  expect(fees).toHaveLength(1001);
  expect(fees.at(-1)?.id).toBe('1000');
});

it('keeps the plan gate ahead of event and fee queries', async () => {
  const f = fixture();
  vi.stubEnv('BILLING_ENVIRONMENT', 'sandbox');
  mocks.access.mockResolvedValue({ features: { advanced_scouting: false } });
  await expect(loadEventOperations('club', 'a')).rejects.toThrow('Redirect');
  expect(mocks.access).toHaveBeenCalledWith('club');
  expect(f.reads).toEqual([]);
});

it('never renders an empty ledger when the fee read fails', async () => {
  fixture('administrator', true, 'event_fees');
  await expect(loadEventOperations('club', 'a')).rejects.toThrow(
    'Event operations could not load.',
  );
});
