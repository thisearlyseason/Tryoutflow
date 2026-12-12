import { ErrorState } from '@/components/feedback/error-state';
import { captureOperationalError } from '@/infrastructure/observability/server-observability';
import { loadWorkspaceShell } from '@/modules/organizations/application/workspace-shell';
import { flattenNavigation } from '@/modules/organizations/components/app-navigation-model';
import { loadTryoutJourney } from '@/modules/tryouts/application/load-tryout-journey';
import Link from 'next/link';
import { OrganizationCommandCenter } from '@/modules/organizations/components/organization-command-center';
import { SupabaseOnboardingProgressGateway } from '@/modules/organizations/infrastructure/supabase-onboarding-progress-gateway';

export default async function OrganizationHomePage({
  params,
}: {
  params: Promise<{ organizationSlug: string }>;
}) {
  const { organizationSlug } = await params;
  const { current, navigation } = await loadWorkspaceShell(organizationSlug);
  if (current.authorization.organizationRole === 'member') {
    const links = flattenNavigation(navigation);
    return (
      <section className="workspace-stack">
        <header>
          <p className="eyebrow">{current.organization.name}</p>
          <h1>My assignments</h1>
          <p>
            {links.length
              ? 'Choose your task to continue.'
              : 'Ask your event organizer to assign you a tryout or session.'}
          </p>
        </header>
        <div className="desk-list">
          {links.map((item) => (
            <Link key={item.href} href={item.href} prefetch={false}>
              {item.label}
            </Link>
          ))}
        </div>
      </section>
    );
  }
  try {
    const [projection, tryouts, athletes, open] = await Promise.all([
      new SupabaseOnboardingProgressGateway(current.client)
        .load(current.organization.id)
        .catch((error) => {
          captureOperationalError(error, {
            actorId: current.userId,
            organizationId: current.organization.id,
            operation: 'home.onboarding',
          });
          return null;
        }),
      current.client
        .from('tryouts')
        .select('id,name,status,updated_at')
        .eq('organization_id', current.organization.id)
        .order('updated_at', { ascending: false })
        .order('id', { ascending: true })
        .limit(4),
      current.client
        .from('athletes')
        .select('id,given_name,family_name,created_at')
        .eq('organization_id', current.organization.id)
        .order('created_at', { ascending: false })
        .order('id', { ascending: true })
        .limit(4),
      current.client
        .from('tryouts')
        .select('id,name,status')
        .eq('organization_id', current.organization.id)
        .in('status', ['draft', 'published'])
        .order('updated_at', { ascending: false })
        .order('id', { ascending: true })
        .limit(5),
    ]);
    const selected = !open.error && open.data?.length === 1 ? open.data[0] : null;
    let action;
    let progressNote;
    if (selected) {
      try {
        const journey = await loadTryoutJourney(current.client, {
          organizationId: current.organization.id,
          tryoutId: selected.id,
          organizationSlug,
          authorization: current.authorization,
        });
        action = journey.primaryAction;
        progressNote = journey.stages.find(
          (stage) => stage.id === journey.nextStage,
        )?.supportingText;
        if (action.href.startsWith('#'))
          action = {
            ...action,
            href: `/app/${organizationSlug}/tryouts/${selected.id}/overview${action.href}`,
          };
      } catch (error) {
        captureOperationalError(error, {
          actorId: current.userId,
          organizationId: current.organization.id,
          operation: 'home.journey',
        });
      }
    }
    return (
      <OrganizationCommandCenter
        organizationSlug={current.organization.slug}
        projection={projection}
        showManagementActions
        openEvents={open.error ? undefined : (open.data ?? undefined)}
        nextAction={action}
        progressNote={progressNote}
        activity={{
          tryouts: tryouts.error ? null : tryouts.data,
          athletes: athletes.error ? null : athletes.data,
        }}
      />
    );
  } catch (error) {
    captureOperationalError(error, {
      actorId: current.userId,
      organizationId: current.organization.id,
      operation: 'onboarding.load',
    });
    return (
      <ErrorState
        title="Workspace unavailable"
        description="Refresh the page to try loading your workspace again."
      />
    );
  }
}
