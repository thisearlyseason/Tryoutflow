import { AppShell } from '../../../../../src/components/layout/app-shell';
import { buildAppNavigation } from '../../../../../src/modules/organizations/components/app-navigation-model';
import { parseOrganizationId, parseUserId } from '../../../../../src/lib/ids';

export default function StaffRecoveryFixture() {
  const assignedEvents = [
    { id: 'first', name: 'U15 Fall Evaluations' },
    { id: 'second', name: 'U17 Fall Evaluations' },
  ];
  const navigation = buildAppNavigation({
    organizationSlug: 'club',
    assignedEvents,
    authorization: {
      userId: parseUserId('11111111-1111-4111-8111-111111111111'),
      organizationId: parseOrganizationId('22222222-2222-4222-8222-222222222222'),
      membershipStatus: 'active',
      organizationRole: 'member',
      assignments: assignedEvents.map(({ id }) => ({
        role: 'checkin',
        scope: { kind: 'tryout', tryoutId: id },
      })),
    },
  });
  return (
    <AppShell
      navigation={navigation}
      organization={{ name: 'Sample club', slug: 'club' }}
      roleLabel="Check-in"
    >
      <h1>Assigned check-in desks</h1>
    </AppShell>
  );
}
