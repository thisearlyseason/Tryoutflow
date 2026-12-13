import { createServerSupabaseClient } from '../../../infrastructure/supabase/server';
import { handleHealthRequest } from '../../../modules/observability/application/health-check';
import { SupabasePlatformAdministrationGateway } from '../../../modules/observability/infrastructure/supabase-platform-administration-gateway';

export const dynamic = 'force-dynamic';

export async function GET() {
  const client = createServerSupabaseClient();
  return handleHealthRequest({
    async readCoarse() {
      const result = await (await client).rpc('public_health_check');
      if (result.error || result.data?.[0]?.status !== 'ok') throw new Error('health unavailable');
      return 'ok';
    },
    async readDetailed() {
      return new SupabasePlatformAdministrationGateway(await client).health();
    },
  });
}
