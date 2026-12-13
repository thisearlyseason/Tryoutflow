import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import Page from '@/app/(participant)/participant/page';
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock('@/infrastructure/supabase/server', () => ({
  createServerSupabaseClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'guardian' } } }) },
    rpc: mocks.rpc,
  }),
}));
vi.mock('@/modules/talent/ui/participant-forms', () => ({
  CorrectionForm: () => null,
  OfferResponse: () => null,
}));
const person = {
  name: 'Linked athlete',
  athlete_id: 'a',
  organization_id: 'club',
  registrations: [{ tryout: 'Spring tryouts', status: 'Registered' }],
  notices: [],
  fees: [],
  feedback: [],
  corrections: [],
};
beforeEach(() => vi.clearAllMocks());
it.each([
  ['participant_offers', 'offers'],
  ['participant_schedule', 'session schedule'],
  ['participant_registration_options', 'registration options'],
])('keeps linked registrations when %s fails', async (failed, label) => {
  mocks.rpc.mockImplementation((rpc: string) =>
    rpc === 'participant_workspace'
      ? { data: [person] }
      : rpc === failed
        ? {
            error: { message: 'unavailable' },
            data: [{ athlete_id: 'a', organization_id: 'club', team: 'Do not show' }],
          }
        : { data: [] },
  );
  render(await Page());
  expect(screen.getByText(/Spring tryouts/)).toBeVisible();
  expect(screen.queryByText('Do not show')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Retry ' + label }));
  expect(mocks.refresh).toHaveBeenCalledTimes(1);
});
it('stops before optional reads if the linked workspace cannot be verified', async () => {
  mocks.rpc.mockResolvedValue({ error: { message: 'denied' }, data: [person] });
  await expect(Page()).rejects.toThrow('Participant information could not load');
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
});

it('shows empty panels for a linked athlete without matching records', async () => {
  mocks.rpc.mockImplementation((rpc: string) => ({
    data:
      rpc === 'participant_workspace'
        ? [{ ...person, registrations: [] }]
        : [
            { organization_id: 'other', athlete_id: 'a', team: 'Other club' },
            { organization_id: 'club', athlete_id: 'b', team: 'Other player' },
          ],
  }));
  render(await Page());
  for (const text of [
    'No registrations yet.',
    'No sessions scheduled.',
    'No other events listed.',
    'No offers yet.',
  ]) {
    expect(screen.getByText(text)).toBeInTheDocument();
  }
  expect(screen.queryByText(/Other club|Other player/)).toBeNull();
});

it('skips optional reads when no athletes are linked', async () => {
  mocks.rpc.mockResolvedValue({ data: [] });
  render(await Page());
  expect(screen.getByText('No athletes linked yet')).toBeVisible();
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
});

it('keeps matching offers, sessions and registration links in the correct athlete panel', async () => {
  const row = { organization_id: 'club', athlete_id: 'a' };
  const responses: Record<string, unknown[]> = {
    participant_workspace: [person, { ...person, athlete_id: 'b', name: 'Sibling' }],
    participant_offers: [{ ...row, team: 'U15 Blue', scenario_id: 'one', response: 'accepted' }],
    participant_schedule: [
      {
        ...row,
        event: 'Spring tryouts',
        session: 'Skating',
        starts_at: '2026-05-01T18:00:00Z',
        ends_at: '2026-05-01T19:00:00Z',
        timezone: 'America/Edmonton',
      },
    ],
    participant_registration_options: [{ ...row, name: 'Summer camp', slug: 'summer' }],
  };
  mocks.rpc.mockImplementation((rpc: string) => ({ data: responses[rpc] }));
  render(await Page());
  expect(screen.getByText('U15 Blue')).toBeVisible();
  expect(screen.getByText('Spring tryouts: Skating')).toBeVisible();
  expect(screen.getByText('Summer camp')).toHaveAttribute('href', '/register/summer?athlete=a');
  expect(screen.getByText('No offers yet.')).toBeVisible();
  expect(screen.getByText('No sessions scheduled.')).toBeVisible();
  expect(screen.getByText('No other events listed.')).toBeInTheDocument();
});
