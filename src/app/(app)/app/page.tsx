import { ErrorState } from '@/components/feedback/error-state';
import { redirect } from 'next/navigation';

import { createServerSupabaseClient } from '@/infrastructure/supabase/server';

export default async function AppLandingPage() {
  const client = await createServerSupabaseClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect('/sign-in');

  const unavailable = (
    <main className="mx-auto max-w-xl p-6">
      <ErrorState
        title="We couldn’t load your workspace"
        description="Your account is still signed in. Try loading your workspace again."
        action={
          <form action="/app" method="get">
            <button className="button-primary" type="submit">
              Try again
            </button>
          </form>
        }
      />
    </main>
  );
  const membership = await client
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .order('created_at', { ascending: true })
    .order('organization_id', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (membership.error) return unavailable;
  if (!membership.data) redirect('/start');

  const organization = await client
    .from('organizations')
    .select('slug')
    .eq('id', membership.data.organization_id)
    .maybeSingle();
  if (organization.error || !organization.data) return unavailable;
  redirect(`/app/${organization.data.slug}/home`);
}
