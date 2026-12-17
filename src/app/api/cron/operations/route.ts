import { runMonitor } from './request-handler';

export const maxDuration = 60;

export async function GET(request: Request) {
  return runMonitor(request, {
    now: new Date(),
    secret: process.env.CRON_SECRET,
    async inspect() {
      const { createAdminSupabaseClient } = await import('@/infrastructure/supabase/admin');
      const { data, error } = await createAdminSupabaseClient()
        .rpc('run_operations_monitor')
        .abortSignal(AbortSignal.timeout(30000));
      if (error) throw new Error('monitor unavailable');
      return data;
    },
    notify:
      process.env.VERCEL_ENV === 'production' && process.env.OPERATIONS_ALERTS_ENABLED === 'true'
        ? async (text, key) => {
            const { ResendEmailProvider } = await import('@/infrastructure/email/resend-provider');
            const provider = new ResendEmailProvider({
              apiKey: process.env.RESEND_API_KEY,
              from: process.env.RESEND_FROM_EMAIL,
              timeoutMs: 10000,
            });
            await provider.send(
              { to: 'team@thesquad.pro', subject: 'TryoutFlow production needs review', text },
              key,
            );
          }
        : undefined,
  });
}
