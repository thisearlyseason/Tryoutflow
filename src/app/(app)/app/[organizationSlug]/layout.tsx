import { loadWorkspaceShell } from '@/modules/organizations/application/workspace-shell';
import { WorkspaceSwitcher } from '@/modules/organizations/components/workspace-switcher';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { describeAppRole } from '@/modules/organizations/components/app-navigation-model';

export default async function OrganizationLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ organizationSlug: string }>;
}) {
  const { organizationSlug } = await params;
  const {
    current: { organization, authorization },
    navigation,
    workspaces,
  } = await loadWorkspaceShell(organizationSlug);
  return (
    <AppShell
      navigation={navigation}
      organization={organization}
      roleLabel={describeAppRole(authorization)}
    >
      <p className="sr-only">{organization.name}</p>
      <WorkspaceSwitcher currentId={organization.id} navigation={workspaces} />
      {children}
    </AppShell>
  );
}
