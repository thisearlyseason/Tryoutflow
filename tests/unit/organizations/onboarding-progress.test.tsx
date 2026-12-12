import { describe, expect, it } from 'vitest';

import {
  createOrganizationDashboardProjection,
  deriveOnboardingProgress,
} from '../../../src/modules/organizations/application/onboarding-progress';
import { OnboardingChecklist } from '../../../src/modules/organizations/components/onboarding-checklist';
import { OrganizationCommandCenter } from '../../../src/modules/organizations/components/organization-command-center';
import { render, screen } from '@testing-library/react';

describe('authoritative onboarding progress', () => {
  it('derives every milestone from durable facts and reports the next incomplete step', () => {
    const progress = deriveOnboardingProgress({
      organizationExists: true,
      settingsConfigured: true,
      registrationConfigured: true,
      activeStaffCount: 2,
      publishedRubricCount: 1,
      sessionCount: 2,
      completedEvaluationCount: 3,
      finalizedRosterCount: 0,
    });

    expect(progress).toMatchObject({ completedCount: 7, totalCount: 8, percent: 88 });
    expect(progress.items.map(({ key, complete }) => [key, complete])).toEqual([
      ['organization', true],
      ['settings', true],
      ['registration', true],
      ['staff', true],
      ['rubric', true],
      ['session', true],
      ['evaluation', true],
      ['finalRoster', false],
    ]);
    expect(progress.next?.key).toBe('finalRoster');
  });

  it('does not accept caller completion booleans or infer later milestones from earlier ones', () => {
    const progress = deriveOnboardingProgress({
      organizationExists: true,
      settingsConfigured: false,
      registrationConfigured: false,
      activeStaffCount: 0,
      publishedRubricCount: 0,
      sessionCount: 0,
      completedEvaluationCount: 0,
      finalizedRosterCount: 0,
    });
    expect(progress.completedCount).toBe(1);
    expect(progress.items.slice(1).every((item) => !item.complete)).toBe(true);
  });

  it('renders durable progress accessibly without a client-storage dependency', () => {
    const progress = deriveOnboardingProgress({
      organizationExists: true,
      settingsConfigured: true,
      registrationConfigured: false,
      activeStaffCount: 0,
      publishedRubricCount: 0,
      sessionCount: 0,
      completedEvaluationCount: 0,
      finalizedRosterCount: 0,
    });
    render(<OnboardingChecklist progress={progress} />);
    expect(screen.getByRole('progressbar', { name: /onboarding progress/i })).toHaveAttribute(
      'aria-valuenow',
      '25',
    );
    expect(screen.getByText('Configure registration')).toBeInTheDocument();
    expect(screen.getAllByText(/complete/i).length).toBeGreaterThan(0);
  });

  it('keeps exact durable facts beside derived progress for dashboard metrics', () => {
    const facts = {
      organizationExists: true,
      settingsConfigured: true,
      registrationConfigured: true,
      activeStaffCount: 12,
      publishedRubricCount: 2,
      sessionCount: 4,
      completedEvaluationCount: 83,
      finalizedRosterCount: 1,
    } as const;
    const projection = createOrganizationDashboardProjection(facts);

    expect(projection.facts).toEqual(facts);
    expect(projection.progress.completedCount).toBe(8);
    render(<OrganizationCommandCenter projection={projection} />);
    expect(screen.getByText('12')).toBeVisible();
    expect(screen.getByText('83')).toBeVisible();
    expect(screen.getByText('Finalized rosters')).toBeVisible();
  });
});

describe('event desk', () => {
  const props = {
    organizationSlug: 'club',
    showManagementActions: true,
    projection: createOrganizationDashboardProjection({
      organizationExists: true,
      settingsConfigured: false,
      registrationConfigured: false,
      activeStaffCount: 0,
      publishedRubricCount: 0,
      sessionCount: 0,
      completedEvaluationCount: 0,
      finalizedRosterCount: 0,
    }),
    activity: { tryouts: [], athletes: [] },
  };
  const event = { id: 'fall', name: 'Fall tryouts', status: 'draft' };
  it('only offers first-event creation after a successful empty event read', () => {
    const { rerender } = render(<OrganizationCommandCenter {...props} openEvents={[]} />);
    expect(screen.getByRole('link', { name: 'Create your first tryout' })).toHaveAttribute(
      'href',
      '/app/club/tryouts/new',
    );
    rerender(<OrganizationCommandCenter {...props} />);
    expect(screen.queryByText('Create your first tryout')).toBeNull();
    expect(screen.getByRole('link', { name: 'View tryouts' })).toHaveAttribute(
      'href',
      '/app/club/tryouts',
    );
  });
  it('resumes one event and requests a choice when two qualify', () => {
    const { rerender } = render(
      <OrganizationCommandCenter
        {...props}
        openEvents={[event]}
        nextAction={{ label: 'Continue setup', href: '/app/club/tryouts/fall/setup/rubrics' }}
      />,
    );
    expect(screen.getByRole('link', { name: 'Continue setup' })).toHaveAttribute(
      'href',
      '/app/club/tryouts/fall/setup/rubrics',
    );
    rerender(
      <OrganizationCommandCenter
        {...props}
        openEvents={[event, { ...event, id: 'spring', name: 'Spring tryouts' }]}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Choose a tryout' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Spring tryouts/ })).toHaveAttribute(
      'href',
      '/app/club/tryouts/spring/overview',
    );
    expect(screen.queryByText('Continue setup')).toBeNull();
  });
  it('keeps the event available when onboarding metrics cannot load', () => {
    render(<OrganizationCommandCenter {...props} projection={null} openEvents={[event]} />);
    expect(screen.getByRole('link', { name: 'Open tryout' })).toHaveAttribute(
      'href',
      '/app/club/tryouts/fall/overview',
    );
    expect(screen.getByRole('status')).toHaveTextContent('temporarily unavailable');
  });

  it('preserves completed history without treating the organization as new', () => {
    render(
      <OrganizationCommandCenter
        {...props}
        openEvents={[]}
        activity={{
          tryouts: [{ ...event, status: 'finalized', updated_at: '2026-12-01' }],
          athletes: [],
        }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Your completed tryouts' })).toBeVisible();
    expect(screen.queryByText('Create your first tryout')).toBeNull();
  });
});
