import { TryoutJourney } from '../../../../../src/modules/tryouts/ui/tryout-journey';
import type { TryoutJourney as Journey } from '../../../../../src/modules/tryouts/application/load-tryout-journey';
const baseHref = '/app/badlands/tryouts/22222222-2222-4222-8222-222222222222';
const journey: Journey = {
  tryout: {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Fall Evaluations',
    slug: 'fall-evaluations',
    status: 'published',
  },
  nextStage: 'run',
  primaryAction: { label: 'Open check-in', href: `${baseHref}/check-in` },
  stages: [
    {
      id: 'prepare',
      title: 'Prepare',
      purpose: 'Configure and publish the tryout.',
      status: 'complete',
      supportingText: 'Tryout published',
      primaryAction: { label: 'Review setup', href: `${baseHref}/setup/review` },
      secondaryActions: [],
    },
    {
      id: 'participants',
      title: 'Participants',
      purpose: 'Bring athletes into the tryout.',
      status: 'ready',
      supportingText: '8 participants registered',
      primaryAction: { label: 'Manage participants', href: `${baseHref}/registration` },
      secondaryActions: [{ label: 'Share registration link', href: '#registration-share' }],
    },
    {
      id: 'run',
      title: 'Run tryout',
      purpose: 'Check in athletes and collect evaluations.',
      status: 'ready',
      supportingText: '2 sessions · 0 check-ins · 0 completed evaluations',
      primaryAction: { label: 'Open check-in', href: `${baseHref}/check-in` },
      secondaryActions: [{ label: 'Review sessions', href: `${baseHref}/sessions` }],
    },
    {
      id: 'decide',
      title: 'Make decisions',
      purpose: 'Review evidence and build rosters.',
      status: 'not-started',
      supportingText: 'No completed evaluations yet',
      primaryAction: { label: 'Review rankings', href: `${baseHref}/rankings` },
      secondaryActions: [{ label: 'Build rosters', href: `${baseHref}/rosters` }],
      blocker: 'Complete at least one evaluation before making decisions.',
    },
    {
      id: 'complete',
      title: 'Complete',
      purpose: 'Communicate and report from immutable roster evidence.',
      status: 'not-started',
      supportingText: 'No finalized roster yet',
      primaryAction: { label: 'Build rosters', href: `${baseHref}/rosters` },
      secondaryActions: [{ label: 'Review reports', href: `${baseHref}/reports` }],
      blocker: 'Finalize a roster before communicating decisions.',
    },
  ],
};

export default function Page() {
  return (
    <main className="app-main">
      <TryoutJourney journey={journey} />
    </main>
  );
}
