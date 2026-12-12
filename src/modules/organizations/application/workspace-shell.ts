import 'server-only';
import { cache } from 'react';
import { loadWorkspaceNavigation } from './team-workspaces';
import { requireOrganizationRouteContext } from './organization-route-context';
import { buildAppNavigation } from '../components/app-navigation-model';

export const loadWorkspaceShell = cache(async (organizationSlug: string) => {
  const current = await requireOrganizationRouteContext(organizationSlug);
  const { organization, authorization, client } = current;
  const { data: hasScoutingAccess } = await client.rpc('can_use_talent', {
    p_organization_id: organization.id,
  });
  const ids =
    authorization.organizationRole === 'member'
      ? [
          ...new Set(
            authorization.assignments
              .filter(({ role }) => role !== 'evaluator')
              .map(({ scope }) => scope.tryoutId),
          ),
        ]
      : [];
  const [workspaces, events] = await Promise.all([
    loadWorkspaceNavigation(client, organization.id),
    ids.length
      ? client
          .from('tryouts')
          .select('id,name')
          .eq('organization_id', organization.id)
          .in('id', ids)
      : null,
  ]);
  return {
    current,
    workspaces,
    navigation: buildAppNavigation({
      authorization,
      assignedEvents: events?.data ?? [],
      organizationSlug: organization.slug,
      hasScoutingAccess: !!hasScoutingAccess,
      isTeamWorkspace: workspaces.isTeam,
    }),
  };
});
