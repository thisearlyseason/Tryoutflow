import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ErrorState } from '@/components/feedback/error-state';
import { SummaryCounts } from '@/components/ui/summary-counts';
import { requireOrganizationRouteContext } from '@/modules/organizations/application/organization-route-context';
import { liveSnapshotTime } from '@/modules/talent/application/live-snapshot-time';
import { LiveRefresh } from '@/modules/talent/ui/live-refresh';
import { eventCoverage } from '@/modules/tryouts/domain/event-coverage';

const filters = {
  all: 'All placements',
  missing: 'Missing observations',
  unassigned: 'No evaluator',
  exceptions: 'Sync exceptions',
} as const;
const states = {
  not_started: 'Not started',
  draft: 'Draft',
  reopened: 'Reopened',
  completed: 'Completed',
  locked: 'Locked',
};

export default async function CoveragePage({
  params,
  searchParams,
}: {
  params: Promise<{ organizationSlug: string; tryoutId: string }>;
  searchParams: Promise<{ filter?: string; page?: string }>;
}) {
  const { organizationSlug, tryoutId } = await params;
  if (!z.uuid().safeParse(tryoutId).success) notFound();
  const { organization, authorization, client } =
    await requireOrganizationRouteContext(organizationSlug);
  if (
    !['owner', 'administrator'].includes(authorization.organizationRole) &&
    !authorization.assignments.some((a) => a.role === 'director' && a.scope.tryoutId === tryoutId)
  )
    notFound();
  const base = `/app/${organizationSlug}/tryouts/${tryoutId}`;
  const { data, error } = await client.rpc('event_coverage', {
    p_organization_id: organization.id,
    p_tryout_id: tryoutId,
  });
  const rows = error ? null : eventCoverage(data);
  if (!rows)
    return (
      <ErrorState
        title="Coverage unavailable"
        description="We couldn’t load the assignments. Refresh to try again."
        action={<Link href={base + '/live'}>Back to live dashboard</Link>}
      />
    );
  const query = await searchParams;
  const filter = z
    .enum(['missing', 'unassigned', 'exceptions', 'all'])
    .catch('all')
    .parse(query.filter);
  const matches = rows.filter((row) =>
    filter === 'missing'
      ? row.missing
      : filter === 'unassigned'
        ? !row.evaluators.length
        : filter === 'exceptions'
          ? row.exception
          : true,
  );
  const pages = Math.max(1, Math.ceil(matches.length / 25));
  const page = Math.min(pages, z.coerce.number().int().positive().catch(1).parse(query.page));
  return (
    <section className="talent-stack">
      <header>
        <p className="eyebrow">Live operations</p>
        <h1>Evaluation coverage</h1>
        <p>
          Each row shows one athlete in one session. Completed and locked scorecards count toward
          coverage.
        </p>
      </header>
      <SummaryCounts
        title="Session placements"
        items={[
          { label: 'Total', value: rows.length },
          { label: 'Fully covered', value: rows.filter((r) => !r.missing).length },
          { label: 'Missing observations', value: rows.filter((r) => r.missing).length },
          { label: 'No evaluator', value: rows.filter((r) => !r.evaluators.length).length },
        ]}
      />
      <LiveRefresh asOf={liveSnapshotTime()} />
      <nav className="flex flex-wrap gap-2" aria-label="Filter coverage">
        {Object.entries(filters).map(([key, label]) => (
          <Link
            prefetch={false}
            key={key}
            href={'?filter=' + key}
            aria-current={filter === key ? 'page' : undefined}
            className={filter === key ? 'button-primary' : 'button-secondary'}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="talent-toolbar">
        <h2>
          {filters[filter]} ({matches.length})
        </h2>
        <Link className="button-secondary" href={base + '/staff'} prefetch={false}>
          Review staff
        </Link>
      </div>
      {filter === 'exceptions' && (
        <p>
          The latest recorded sync attempt had an exception. Check with the evaluator before
          requesting another score.
        </p>
      )}
      {!matches.length && (
        <p className="talent-card">
          {rows.length
            ? 'No placements match this filter.'
            : 'No session placements are visible for this event.'}
        </p>
      )}
      {matches.slice((page - 1) * 25, page * 25).map((row, i) => (
        <article key={i} className="talent-card">
          <div className="talent-toolbar">
            <h3>{row.name}</h3>
            <strong>
              {row.evaluators.length
                ? `${row.completed} of ${row.evaluators.length} complete`
                : 'No evaluator assigned'}
            </strong>
          </div>
          <p className="talent-meta">
            {[row.session, row.group, row.checked_in_at ? 'Checked in' : 'Not checked in']
              .filter(Boolean)
              .join(' · ')}
          </p>
          <ul className="mt-3 divide-y divide-[var(--color-border)]">
            {row.evaluators.map((e, j) => (
              <li className="flex flex-wrap justify-between gap-2 py-2" key={j}>
                <span>{e.name}</span>
                <strong>
                  {states[e.state]}
                  {e.latest_sync_outcome && e.latest_sync_outcome !== 'synced'
                    ? ' · Sync exception'
                    : ''}
                </strong>
              </li>
            ))}
          </ul>
        </article>
      ))}
      {pages > 1 && (
        <nav aria-label="Coverage pages" className="talent-toolbar">
          {page > 1 && (
            <Link
              className="button-secondary"
              prefetch={false}
              href={`?filter=${filter}&page=${page - 1}`}
            >
              Previous
            </Link>
          )}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link
              className="button-secondary"
              prefetch={false}
              href={`?filter=${filter}&page=${page + 1}`}
            >
              Next
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
