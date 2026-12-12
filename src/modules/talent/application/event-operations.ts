import 'server-only';
import { notFound } from 'next/navigation';
import { pages, talentContext } from './workspace';

export async function loadEventOperations(slug: string, tryoutId: string) {
  // Keep the existing scouting entitlement, organization membership, and RLS checks.
  const { client, organization, authorization } = await talentContext(slug);
  if (!['owner', 'administrator'].includes(authorization.organizationRole)) notFound();
  const event = await client
    .from('tryouts')
    .select('id,name')
    .eq('organization_id', organization.id)
    .eq('id', tryoutId)
    .maybeSingle();
  if (event.error) throw new Error('Event operations could not load.');
  if (!event.data) notFound();

  const [athletes, notices, fees] = await Promise.all([
    // Organizers can record fees before registration. Retain the full authorized selector.
    pages(
      (offset) =>
        client
          .from('athletes')
          .select('id,given_name,family_name')
          .eq('organization_id', organization.id)
          .order('family_name')
          .order('id')
          .range(offset, offset + 999),
      'Athlete selection',
    ),
    pages(
      (offset) =>
        client
          .from('event_notices')
          .select('id,tryout_id,title,body,category,status,version')
          .eq('organization_id', organization.id)
          .eq('tryout_id', tryoutId)
          .order('created_at', { ascending: false })
          .order('id')
          .range(offset, offset + 999),
      'Event notices',
    ),
    pages(
      (offset) =>
        client
          .from('event_fees')
          .select(
            'id,tryout_id,athlete_id,description,currency,amount_cents,paid_cents,refunded_cents,waived_cents,due_on,reference,note,version',
          )
          .eq('organization_id', organization.id)
          .eq('tryout_id', tryoutId)
          .order('id')
          .range(offset, offset + 999),
      'Event fees',
    ),
  ]);
  if (!athletes.data || !notices.data || !fees.data)
    throw new Error('Event operations could not load.');
  return { event: event.data, athletes: athletes.data, notices: notices.data, fees: fees.data };
}
