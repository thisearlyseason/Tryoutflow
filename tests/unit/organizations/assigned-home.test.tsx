import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

const mock = vi.hoisted(() => ({
  shell: vi.fn(),
  from: vi.fn(),
  projection: vi.fn(),
  journey: vi.fn(),
}));
vi.mock('@/modules/organizations/application/workspace-shell', () => ({
  loadWorkspaceShell: mock.shell,
}));
vi.mock('@/modules/organizations/infrastructure/supabase-onboarding-progress-gateway', () => ({
  SupabaseOnboardingProgressGateway: class {
    load = mock.projection;
  },
}));
vi.mock('@/modules/tryouts/application/load-tryout-journey', () => ({
  loadTryoutJourney: mock.journey,
}));
import Page from '@/app/(app)/app/[organizationSlug]/home/page';

const params = Promise.resolve({ organizationSlug: 'club' });
beforeEach(() => vi.clearAllMocks());
it('shows authorized staff tasks without requesting manager data', async () => {
  mock.shell.mockResolvedValue({
    current: {
      authorization: { organizationRole: 'member' },
      organization: { name: 'Test club' },
      client: { from: mock.from },
    },
    navigation: [
      {
        id: 'workspace',
        label: 'My workspace',
        items: [{ href: '/app/club/evaluate', label: 'Evaluate', icon: 'evaluate' }],
      },
    ],
  });
  render(await Page({ params }));
  expect(screen.getByRole('link', { name: 'Evaluate' })).toHaveAttribute(
    'href',
    '/app/club/evaluate',
  );
  expect(mock.projection).not.toHaveBeenCalled();
  expect(mock.from).not.toHaveBeenCalled();
  expect(mock.journey).not.toHaveBeenCalled();
});
it('gives a member without assignments a way forward without exposing management links', async () => {
  mock.shell.mockResolvedValue({
    current: { authorization: { organizationRole: 'member' }, organization: { name: 'Test club' } },
    navigation: [],
  });
  render(await Page({ params }));
  expect(screen.getByText(/Ask your event organizer/)).toBeVisible();
  expect(screen.queryByRole('link')).toBeNull();
});
