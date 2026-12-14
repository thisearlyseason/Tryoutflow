import { z } from 'zod';

const placement = z.object({
  name: z.string(),
  session: z.string(),
  group: z.string().nullable(),
  checked_in_at: z.string().nullable(),
  evaluators: z.array(
    z.object({
      name: z.string(),
      state: z.enum(['not_started', 'draft', 'reopened', 'completed', 'locked']),
      latest_sync_outcome: z.string().nullable(),
    }),
  ),
});

export function eventCoverage(data: unknown) {
  const parsed = z.array(placement).safeParse(data);
  if (!parsed.success) return null;
  return parsed.data.map((row) => {
    const completed = row.evaluators.filter(
      (e) => e.state === 'completed' || e.state === 'locked',
    ).length;
    const missing = row.evaluators.length === 0 || completed < row.evaluators.length;
    const exception = row.evaluators.some(
      (e) => e.latest_sync_outcome !== null && e.latest_sync_outcome !== 'synced',
    );
    return { ...row, completed, missing, exception };
  });
}
