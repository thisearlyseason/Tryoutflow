import { NativeBillingEntry } from '../../../../../../../src/modules/subscriptions/ui/native-billing-entry';
import { AppShell } from '../../../../../../../src/components/layout/app-shell';
import { OrganizationCommandCenter } from '../../../../../../../src/modules/organizations/components/organization-command-center';
import { createOrganizationDashboardProjection } from '../../../../../../../src/modules/organizations/application/onboarding-progress';
const groups = [
  {
    id: 'overview',
    label: 'Overview',
    items: [{ href: '/app/local/home', label: 'Home', icon: 'home' as const }],
  },
  {
    id: 'operations',
    label: 'Operations',
    items: [
      { href: '/app/local/tryouts', label: 'Tryouts', icon: 'tryouts' as const },
      { href: '/app/local/athletes', label: 'Athletes', icon: 'athletes' as const },
    ],
  },
  {
    id: 'manage',
    label: 'Manage',
    items: [
      { href: '/app/local/organization/billing', label: 'Billing', icon: 'organization' as const },
    ],
  },
];
export default async function Page({ params }: { params: Promise<{ screen: string[] }> }) {
  const { screen } = await params;
  const projection = createOrganizationDashboardProjection({
    organizationExists: true,
    settingsConfigured: false,
    registrationConfigured: false,
    activeStaffCount: 0,
    publishedRubricCount: 0,
    sessionCount: 0,
    completedEvaluationCount: 0,
    finalizedRosterCount: 0,
  });
  return (
    <AppShell
      organization={{ name: 'LOCAL LAYOUT FIXTURE', slug: 'local' }}
      roleLabel="Owner"
      navigation={groups}
    >
      {screen[0] === 'home' ? (
        <OrganizationCommandCenter
          organizationSlug="local"
          showManagementActions
          activity={{
            tryouts: screen[1]
              ? [
                  {
                    id: 'u15',
                    name: 'U15 Fall Evaluations',
                    status: 'published',
                    updated_at: '2026-12-09',
                  },
                ]
              : [],
            athletes: [],
          }}
          openEvents={
            screen[1] === 'returning'
              ? [{ id: 'u15', name: 'U15 Fall Evaluations', status: 'published' }]
              : screen[1] === 'choose'
                ? [
                    { id: 'u15', name: 'U15 Fall Evaluations', status: 'published' },
                    { id: 'u17', name: 'U17 Fall Evaluations', status: 'draft' },
                  ]
                : []
          }
          nextAction={
            screen[1] === 'returning'
              ? { label: 'Open check-in', href: '/app/local/tryouts/u15/check-in' }
              : undefined
          }
          progressNote={screen[1] === 'returning' ? 'Skills session · Rink 1' : undefined}
          projection={projection}
        />
      ) : (
        <section className="card">
          <h1>{screen.join(' / ')}</h1>
          <p>Local synthetic layout fixture. No live account or payment data.</p>
          {screen.join('/') === 'organization/billing' ? <NativeBillingEntry slug="local" /> : null}
          <div style={{ minHeight: 900 }}>Scrollable page content</div>
          <p>End of page</p>
        </section>
      )}
    </AppShell>
  );
}
