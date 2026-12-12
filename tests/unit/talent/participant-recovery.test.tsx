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
