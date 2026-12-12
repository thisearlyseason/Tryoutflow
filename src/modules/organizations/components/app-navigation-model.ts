import type { AuthorizationContext } from '../application/capabilities';

export type NavigationIcon =
  'home' | 'tryouts' | 'athletes' | 'evaluate' | 'reports' | 'organization';

export type NavigationItem = Readonly<{
  href: string;
  label: string;
  accessibleLabel?: string;
  icon: NavigationIcon;
}>;

export type NavigationGroup = Readonly<{
  id: string;
  label: string;
  items: readonly NavigationItem[];
}>;

function uniqueTryouts(authorization: AuthorizationContext, roles: readonly string[]) {
  return [
    ...new Set(
      authorization.assignments
        .filter((assignment) => roles.includes(assignment.role))
        .map((assignment) => assignment.scope.tryoutId),
    ),
  ];
}

export function buildAppNavigation({
  authorization,
  organizationSlug,
  hasScoutingAccess = false,
  isTeamWorkspace = false,
  assignedEvents = [],
}: {
  authorization: AuthorizationContext;
  organizationSlug: string;
  hasScoutingAccess?: boolean;
  isTeamWorkspace?: boolean;
  assignedEvents?: readonly { id: string; name: string }[];
}): NavigationGroup[] {
  const base = `/app/${organizationSlug}`;
  const managesOrganization =
    authorization.organizationRole === 'owner' ||
    authorization.organizationRole === 'administrator';

  if (managesOrganization) {
    return [
      {
        id: 'overview',
        label: 'Overview',
        items: [{ href: `${base}/home`, label: 'Home', icon: 'home' }],
      },
      {
        id: 'operations',
        label: 'Operations',
        items: [
          { href: `${base}/tryouts`, label: 'Tryouts', icon: 'tryouts' },
          { href: `${base}/evaluators`, label: 'Evaluators', icon: 'evaluate' },
          { href: `${base}/reports`, label: 'Reports', icon: 'reports' },
          ...(authorization.assignments.some(({ role }) => role === 'evaluator')
            ? [{ href: `${base}/evaluate`, label: 'Evaluate', icon: 'evaluate' as const }]
            : []),
        ],
      },
      {
        id: 'people',
        label: 'Athletes',
        items: [
          { href: `${base}/athletes`, label: 'Athletes', icon: 'athletes' },
          { href: `${base}/scouting`, label: 'Scouting', icon: 'evaluate' },
          { href: `${base}/performance`, label: 'Performance', icon: 'reports' },
        ],
      },
      {
        id: 'organization',
        label: 'Organization',
        items: [
          ...(!isTeamWorkspace
            ? [
                {
                  href: `${base}/organization/teams`,
                  label: 'Team workspaces',
                  icon: 'organization' as const,
                },
              ]
            : []),
          { href: `${base}/participants`, label: 'Participant access', icon: 'athletes' },
          { href: `${base}/organization/members`, label: 'Members', icon: 'organization' },
          {
            href: `${base}/organization/integrations`,
            label: 'Integrations',
            icon: 'organization',
          },
          { href: `${base}/organization/audit`, label: 'Audit', icon: 'reports' },
          { href: `${base}/organization/settings`, label: 'Settings', icon: 'organization' },
          ...(authorization.organizationRole === 'owner'
            ? [
                {
                  href: `${base}/organization/billing`,
                  label: 'Billing',
                  icon: 'organization' as const,
                },
              ]
            : []),
        ],
      },
    ];
  }

  const evaluator = authorization.assignments.some(({ role }) => role === 'evaluator');
  const directorTryouts = uniqueTryouts(authorization, ['director']);
  const reviewerTryouts = uniqueTryouts(authorization, ['reviewer']);
  const checkinTryouts = uniqueTryouts(authorization, ['checkin']);
  const ids = [...new Set([...checkinTryouts, ...directorTryouts, ...reviewerTryouts])].sort();
  const names = new Map(assignedEvents.map(({ id, name }) => [id, name.trim()]));
  function scopedItem(
    tryoutId: string,
    segment: string,
    action: string,
    icon: NavigationIcon,
  ): NavigationItem {
    const name = names.get(tryoutId);
    const number = ids.indexOf(tryoutId) + 1;
    const event = name
      ? ids.filter((id) => names.get(id) === name).length > 1
        ? `${name} (event ${number})`
        : name
      : ids.length === 1
        ? 'Assigned event'
        : `Assigned event ${number}`;
    return { label: `${action} · ${event}`, href: `${base}/tryouts/${tryoutId}/${segment}`, icon };
  }
  const items: NavigationItem[] = [
    ...(hasScoutingAccess
      ? [
          { href: `${base}/scouting`, label: 'Scouting', icon: 'evaluate' as const },
          { href: `${base}/performance`, label: 'Performance', icon: 'reports' as const },
          { href: `${base}/search`, label: 'Search athletes', icon: 'athletes' as const },
        ]
      : []),
    ...(evaluator
      ? [{ href: `${base}/evaluate`, label: 'Evaluate', icon: 'evaluate' as const }]
      : []),
    ...checkinTryouts.map((tryoutId) => scopedItem(tryoutId, 'check-in', 'Check-in', 'tryouts')),
    ...directorTryouts.flatMap((tryoutId) => [
      scopedItem(tryoutId, 'live', 'Live', 'home'),
      scopedItem(tryoutId, 'staff', 'Staff', 'organization'),
      scopedItem(tryoutId, 'rankings', 'Rankings', 'reports'),
      scopedItem(tryoutId, 'rosters', 'Rosters', 'athletes'),
      scopedItem(tryoutId, 'reports', 'Reports', 'reports'),
    ]),
    ...reviewerTryouts.flatMap((tryoutId) => [
      scopedItem(tryoutId, 'rankings', 'Rankings', 'reports'),
      scopedItem(tryoutId, 'rosters', 'Rosters', 'athletes'),
      scopedItem(tryoutId, 'reports', 'Reports', 'reports'),
    ]),
  ];
  const seen = new Set<string>();
  const deduplicated = items.filter(({ href }) => (seen.has(href) ? false : seen.add(href)));
  return deduplicated.length
    ? [{ id: 'workspace', label: 'My workspace', items: deduplicated }]
    : [];
}

export function flattenNavigation(groups: readonly NavigationGroup[]): NavigationItem[] {
  return groups.flatMap(({ items }) => items);
}

export function describeAppRole(authorization: AuthorizationContext) {
  if (authorization.organizationRole === 'owner') return 'Owner';
  if (authorization.organizationRole === 'administrator') return 'Administrator';
  const roles = [...new Set(authorization.assignments.map(({ role }) => role))];
  return roles.length
    ? roles
        .map((role) =>
          role === 'checkin' ? 'Check-in' : `${role[0]?.toUpperCase()}${role.slice(1)}`,
        )
        .join(' · ')
    : 'Member';
}
