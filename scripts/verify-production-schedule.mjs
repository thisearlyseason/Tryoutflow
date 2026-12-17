// Run from a Vercel-linked TryoutFlow directory. No request bodies or logs are printed.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const worker = '/api/jobs/process';
const operations = '/api/cron/operations';
const daily = '/api/cron/account-deletion';
const hour = 3600000;

export function verifySchedule(output, end, includeOperations = false) {
  const start = end - 24 * hour;
  if (!Number.isSafeInteger(end) || end % hour) throw Error('Invalid window');
  const lines = output
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  const summary = lines.pop();
  if (
    summary?.type !== 'summary' ||
    summary.pagination?.hasMore !== false ||
    !Array.isArray(summary.excludedIntervals) ||
    summary.excludedIntervals.length ||
    Date.parse(summary.timeRange?.start) !== start ||
    Date.parse(summary.timeRange?.end) !== end
  )
    throw Error('Incomplete window');
  const requests = lines.filter((line) => line.type === 'request');
  if (
    requests.length !== summary.recordsReturned ||
    requests.length !== (includeOperations ? 385 : 289)
  )
    throw Error('Incomplete schedule');
  const slots = new Set();
  const monitorSlots = new Set();
  let deletion = 0;
  for (const { data: r } of requests) {
    const t = Date.parse(r.timestamp);
    if (
      !(t >= start && t < end) ||
      r.environment !== 'production' ||
      r.requestMethod !== 'GET' ||
      r.httpStatus !== 200
    )
      throw Error('Invalid response');
    if (r.requestPath === worker) slots.add(Math.floor((t - start) / 300000));
    else if (r.requestPath === daily && new Date(t).getUTCHours() === 13) deletion++;
    else if (
      includeOperations &&
      r.requestPath === operations &&
      new Date(t).getUTCMinutes() % 15 === 2
    )
      monitorSlots.add(Math.floor((t - start) / 900000));
    else throw Error('Unexpected route or hour');
  }
  if (includeOperations && monitorSlots.size !== 96) throw Error('Missing monitor slot');
  if (slots.size !== 288 || deletion !== 1) throw Error('Missing or duplicate slot');
  return {
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
    workerSlots: slots.size,
    dailyRequests: deletion,
    ...(includeOperations ? { monitorSlots: monitorSlots.size } : {}),
  };
}

if (import.meta.main) {
  try {
    const includeOperations = process.argv[2] === '--include-operations';
    if (process.argv.length !== (includeOperations ? 3 : 2)) throw Error('Invalid option');
    const project = JSON.parse(readFileSync('.vercel/project.json', 'utf8'));
    if (
      project.projectName !== 'tryout' ||
      project.projectId !== 'prj_3oAxXhX98AXJ2mEWYi56n5iZneWI'
    )
      throw Error('Wrong project');
    const end = Math.floor((Date.now() - 300000) / hour) * hour;
    const result = spawnSync(
      'vercel',
      [
        'logs',
        'requests',
        '--environment',
        'production',
        '--since',
        new Date(end - 24 * hour).toISOString(),
        '--until',
        new Date(end).toISOString(),
        '-q',
        `requestPath:"${worker}" OR requestPath:"${daily}"` +
          (includeOperations ? ` OR requestPath:"${operations}"` : ''),
        '--limit',
        '500',
        '--json',
      ],
      { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 },
    );
    if (result.status !== 0) throw Error('Log query failed');
    console.log(JSON.stringify(verifySchedule(result.stdout, end, includeOperations)));
  } catch {
    console.error(
      'Schedule verification failed. Check the Vercel project, log coverage and cron responses.',
    );
    process.exitCode = 1;
  }
}
