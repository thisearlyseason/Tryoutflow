import { expect, it } from 'vitest';
import { eventCoverage } from '../../../src/modules/tryouts/domain/event-coverage';
const row = { name: 'Athlete A', session: 'Skills', group: null, checked_in_at: null };
const score = (state: string, latest_sync_outcome: string | null = null) => ({
  name: 'Coach',
  state,
  latest_sync_outcome,
});
it('keeps missing, unassigned and historical sync exceptions distinct', () => {
  const rows = eventCoverage([
    { ...row, evaluators: [] },
    { ...row, evaluators: [score('draft'), score('reopened'), score('not_started')] },
    { ...row, evaluators: [score('completed', 'synced'), score('locked', 'conflict')] },
    { ...row, evaluators: [score('completed'), score('draft')] },
  ]);
  expect(rows?.map(({ completed, missing, exception }) => [completed, missing, exception])).toEqual(
    [
      [0, true, false],
      [0, true, false],
      [2, false, true],
      [1, true, false],
    ],
  );
});
it('distinguishes malformed data from an empty session list and drops private fields', () => {
  expect(eventCoverage(null)).toBeNull();
  expect(eventCoverage([])).toEqual([]);
  expect(eventCoverage([{ ...row, evaluators: [score('unknown')] }])).toBeNull();
  expect(
    eventCoverage([{ ...row, athlete_id: 'private', evaluators: [] }])?.[0],
  ).not.toHaveProperty('athlete_id');
});
