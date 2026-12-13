import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CorrectionForm } from '@/modules/talent/ui/participant-forms';

const mocks = vi.hoisted(() => ({ requestCorrection: vi.fn(), refresh: vi.fn() }));
vi.mock('@/modules/talent/application/participant-actions', () => mocks);
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));

it('keeps retries on the same request and separates a second correction', async () => {
  mocks.requestCorrection
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue({ ok: true, message: 'Saved.' });
  render(<CorrectionForm organizationId="club" athleteId="a" />);
  const field = screen.getByRole('textbox');
  const send = () => fireEvent.click(screen.getByText('Submit correction request'));
  fireEvent.change(field, { target: { value: 'First' } });
  send();
  expect(field).toHaveAttribute('readonly');
  await screen.findByText(/still here/);
  expect(field).toHaveValue('First');
  expect(field).not.toHaveAttribute('readonly');
  send();
  await screen.findByText('Saved.');
  expect(field).toHaveAttribute('readonly');
  fireEvent.click(screen.getByText('Start another request'));
  expect(field).toHaveFocus();
  expect(field).toHaveValue('');
  fireEvent.change(field, { target: { value: 'Second' } });
  send();
  await screen.findByText('Saved.');
  const [first, retry, second] = mocks.requestCorrection.mock.calls.map(([value]) => value);
  expect(retry).toEqual(first);
  expect(second.id).not.toBe(first.id);
  expect(second.request_text).toBe('Second');
  expect(mocks.refresh).toHaveBeenCalledTimes(2);
});
