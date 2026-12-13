import { getCommunicationEnvironment, getServerEnvironment } from '../src/lib/env.ts';

// Report only known field names. Schema errors may contain private values.
export function cronProblems(env) {
  const problems = new Set();
  for (const validate of [getServerEnvironment, getCommunicationEnvironment]) {
    try {
      validate(env);
    } catch (error) {
      if (!Array.isArray(error.issues)) throw error;
      for (const issue of error.issues) problems.add(issue.path[0]);
    }
  }

  const keys = ['CRON_SECRET', 'JOB_PROCESSOR_CRON_SECRET'];
  for (const key of keys) {
    const value = env[key];
    if (!value || !/^[!-~]+$/u.test(value)) problems.add(key);
    if (
      env['NEXT_PUBLIC_' + key] ||
      (value &&
        Object.entries(env).some(
          ([name, visible]) => name.startsWith('NEXT_PUBLIC_') && visible === value,
        ))
    )
      problems.add(key + ' exposed publicly');
  }
  if (env.CRON_SECRET && env.CRON_SECRET === env.JOB_PROCESSOR_CRON_SECRET)
    problems.add('scheduler and worker credentials must differ');
  return [...problems];
}

if (import.meta.main) {
  const problems = cronProblems(process.env);
  if (problems.length) {
    console.error('Cron configuration failed. Check ' + problems.join(', '));
    process.exitCode = 1;
  } else {
    console.log('Local cron configuration passed. No requests sent.');
  }
}
