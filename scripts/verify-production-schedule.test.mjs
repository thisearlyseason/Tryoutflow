import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifySchedule } from './verify-production-schedule.mjs';

const end = Date.UTC(2026, 11, 17, 18);
const start = end - 86400000;
function sample(change = () => {}) {
  const rows = Array.from({ length: 289 }, (_, i) => ({
    type: 'request',
    data: {
      environment: 'production',
      requestMethod: 'GET',
      httpStatus: 200,
      requestPath: i === 288 ? '/api/cron/account-deletion' : '/api/jobs/process',
      timestamp: new Date(start + (i === 288 ? 19 * 3600000 : i * 300000) + 24000).toISOString(),
    },
  }));
  const summary = {
    type: 'summary',
    timeRange: { start: new Date(start).toISOString(), end: new Date(end).toISOString() },
    pagination: { hasMore: false },
    excludedIntervals: [],
    recordsReturned: rows.length,
  };
  change(rows, summary);
  return [...rows, summary].map((row) => JSON.stringify(row)).join('\n');
}
test('accepts all 288 slots and one daily request regardless of order', () => {
  const result = verifySchedule(
    sample((rows) => rows.reverse()),
    end,
  );
  assert.equal(result.workerSlots, 288);
  assert.equal(result.dailyRequests, 1);
});
for (const [name, change] of Object.entries({
  'duplicate replacing missed slot': (rows) => {
    rows[1] = rows[0];
  },
  'failed request': (rows) => {
    rows[1].data.httpStatus = 500;
  },
  'preview traffic': (rows) => {
    rows[2].data.environment = 'preview';
  },
  'daily at wrong hour': (rows) => {
    rows[288].data.timestamp = rows[0].data.timestamp;
  },
  'outside window': (rows) => {
    rows[1].data.timestamp = new Date(end).toISOString();
  },
  'partial logs': (_, s) => {
    s.pagination.hasMore = true;
  },
  'excluded interval': (_, s) => {
    s.excludedIntervals.push({});
  },
  'missing request': (rows) => {
    rows.pop();
  },
  'wrong window': (_, s) => {
    s.timeRange.start = s.timeRange.end;
  },
}))
  test('rejects ' + name, () => assert.throws(() => verifySchedule(sample(change), end)));

function withOperations(duplicate = false) {
  return sample((rows, summary) => {
    for (let i = 0; i < 96; i++)
      rows.push({
        type: 'request',
        data: {
          environment: 'production',
          requestMethod: 'GET',
          httpStatus: 200,
          requestPath: '/api/cron/operations',
          timestamp: new Date(
            start + ((duplicate && i === 95 ? 94 : i) * 15 + 2) * 60000,
          ).toISOString(),
        },
      });
    summary.recordsReturned = rows.length;
  });
}
test('requires all 96 distinct monitor windows after activation', () => {
  assert.equal(verifySchedule(withOperations(), end, true).monitorSlots, 96);
  assert.throws(() => verifySchedule(withOperations(true), end, true));
  assert.throws(() => verifySchedule(sample(), end, true));
});
