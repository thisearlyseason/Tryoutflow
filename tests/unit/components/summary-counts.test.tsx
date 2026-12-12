import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SummaryCounts } from '@/components/ui/summary-counts';

it('keeps zero decisions visible and associates each count with its label', () => {
  render(
    <SummaryCounts
      title="Selection summary"
      items={[
        { label: 'Selected', value: 11 },
        { label: 'Undecided', value: 0 },
      ]}
    />,
  );
  const section = screen.getByRole('region', { name: 'Selection summary' });
  const terms = within(section).getAllByRole('term');
  expect(terms.map((term) => [term.textContent, term.nextElementSibling?.textContent])).toEqual([
    ['Selected', '11'],
    ['Undecided', '0'],
  ]);
});
