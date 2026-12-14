import { redirect } from 'next/navigation';
import { StartForm } from '../../../modules/organizations/ui/start-form';

import { AuthShell } from '../../../components/layout/auth-shell';
import { Button } from '../../../components/ui/button';
import { createOrganization } from '../../../modules/organizations/application/create-organization';
import { createServerSupabaseClient } from '../../../infrastructure/supabase/server';
import { parseUserId } from '../../../lib/ids';
import { trackSupabaseWorkflowSafely } from '../../../infrastructure/analytics/supabase-analytics-provider';
import { createCorrelationId } from '../../../modules/observability/domain/correlation-id';

export default function StartPage() {
  async function submit(_previous: string, formData: FormData) {
    'use server';
    const client = await createServerSupabaseClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    const wantsPro = formData.get('plan') === 'pro';
    if (!user)
      redirect(wantsPro ? '/sign-in?next=%2Fstart%3Fplan%3Dpro' : '/sign-in?next=%2Fstart');
    const result = await createOrganization(
      {
        name: formData.get('name'),
        slug: formData.get('slug'),
        timezone: formData.get('timezone'),
      },
      { userId: parseUserId(user.id) },
    );
    if (!result.ok) return result.error.code;
    await trackSupabaseWorkflowSafely(client, {
      name: 'workflow.completed',
      workflow: 'onboarding',
      organizationId: result.value.organization.id,
      correlationId: createCorrelationId(),
    });
    redirect(
      `/app/${result.value.organization.slug}/${wantsPro || process.env.BILLING_ENVIRONMENT ? 'organization/billing' : 'home'}`,
    );
  }

  return (
    <AuthShell
      description="Create a workspace for your team, club or academy. You’ll be its first owner."
      eyebrow="Organization setup"
      footer={
        <form action="/auth/sign-out" method="post">
          <Button variant="quiet" type="submit">
            Sign out
          </Button>
        </form>
      }
      title="Set up your organization"
    >
      <StartForm action={submit} />
    </AuthShell>
  );
}
