import Link from 'next/link';
import Image from 'next/image';
import { SummaryCounts } from '../../../components/ui/summary-counts';
import { LinkButton } from '../../../components/ui/link-button';
import type { OrganizationDashboardProjection } from '../application/onboarding-progress';
import { DashboardActivity, type DashboardActivityData } from './dashboard-activity';
import { OnboardingChecklist } from './onboarding-checklist';

export function OrganizationCommandCenter({
  organizationSlug,
  projection,
  activity,
  openEvents,
  nextAction,
  progressNote,
  showManagementActions = false,
}: {
  organizationSlug?: string;
  projection: OrganizationDashboardProjection | null;
  activity?: DashboardActivityData;
  openEvents?: readonly { id: string; name: string; status: string }[];
  progressNote?: string;
  nextAction?: { href: string; label: string };
  showManagementActions?: boolean;
}) {
  const base = organizationSlug && showManagementActions ? `/app/${organizationSlug}` : null;
  const first = openEvents?.length === 0 && activity?.tryouts?.length === 0;
  const single = openEvents?.length === 1 ? openEvents[0] : undefined;
  const multiple = openEvents !== undefined && openEvents.length > 1;
  const title = first
    ? 'Prepare your first tryout'
    : single
      ? single.name
      : multiple
        ? 'Choose a tryout'
        : openEvents?.length === 0 && activity?.tryouts?.length
          ? 'Your completed tryouts'
          : 'Your tryouts';
  return (
    <div className="workspace-stack dashboard-workspace">
      <header className="event-desk">
        <div>
          <p className="eyebrow">{single ? single.status : 'Event desk'}</p>
          <h1>{title}</h1>
          <p>
            {first
              ? 'Start with an event name and dates. You can return to setup before publishing.'
              : multiple
                ? 'Select the event you want to work on.'
                : single
                  ? (progressNote ?? 'Open the event to review its current progress.')
                  : 'Open your tryout directory to review events or start a new one.'}
          </p>
          {base && !multiple && (
            <LinkButton
              href={
                first
                  ? `${base}/tryouts/new`
                  : single
                    ? (nextAction?.href ?? `${base}/tryouts/${single.id}/overview`)
                    : `${base}/tryouts`
              }
            >
              {first
                ? 'Create your first tryout'
                : single
                  ? (nextAction?.label ?? 'Open tryout')
                  : 'View tryouts'}
            </LinkButton>
          )}
          {base && multiple && (
            <div className="desk-list">
              {openEvents.slice(0, 4).map((event) => (
                <Link key={event.id} prefetch={false} href={`${base}/tryouts/${event.id}/overview`}>
                  <strong>{event.name}</strong>
                  <span>{event.status}</span>
                </Link>
              ))}
              {openEvents.length > 4 && (
                <Link prefetch={false} href={`${base}/tryouts`}>
                  View all tryouts
                </Link>
              )}
            </div>
          )}
        </div>
        {first && (
          <div className="desk-art">
            <Image
              src="/images/team-training.jpg"
              alt=""
              fill
              sizes="(min-width: 900px) 32vw, 0px"
            />
          </div>
        )}
      </header>
      {!first && projection && (
        <SummaryCounts
          title="Program totals"
          items={[
            { label: 'Staff ready', value: projection.facts.activeStaffCount },
            { label: 'Sessions', value: projection.facts.sessionCount },
            { label: 'Evaluations complete', value: projection.facts.completedEvaluationCount },
            { label: 'Finalized rosters', value: projection.facts.finalizedRosterCount },
          ]}
        />
      )}
      {!first && showManagementActions && activity && organizationSlug && (
        <div className="dashboard-columns">
          <DashboardActivity data={activity} organizationSlug={organizationSlug} />
        </div>
      )}
      {projection ? (
        <OnboardingChecklist organizationSlug={organizationSlug} progress={projection.progress} />
      ) : (
        <p role="status">Program metrics and setup progress are temporarily unavailable.</p>
      )}
    </div>
  );
}
