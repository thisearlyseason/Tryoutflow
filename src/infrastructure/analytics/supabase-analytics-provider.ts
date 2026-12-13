import 'server-only';

import { AppError } from '../../modules/observability/domain/app-error';
import { captureOperationalError } from '../observability/server-observability';
import {
  serializeAnalyticsEvent,
  type AnalyticsEvent,
  type AnalyticsProvider,
} from './analytics-provider';

type AnalyticsResult = PromiseLike<{ data: unknown; error: unknown }>;
type AnalyticsRpcClient = {
  rpc(
    name: 'enqueue_analytics_event',
    args: {
      p_organization_id: string;
      p_event_name: string;
      p_workflow: string;
      p_correlation_id: string;
    },
  ): AnalyticsResult & { abortSignal(signal: AbortSignal): AnalyticsResult };
};

export class SupabaseAnalyticsProvider implements AnalyticsProvider {
  constructor(private readonly client: AnalyticsRpcClient) {}

  async track(event: AnalyticsEvent, signal?: AbortSignal): Promise<void> {
    const serialized = serializeAnalyticsEvent(event);
    if (!serialized) throw new Error('Invalid privacy-safe analytics event');
    const request = this.client.rpc('enqueue_analytics_event', {
      p_organization_id: serialized.organizationId,
      p_event_name: serialized.name,
      p_workflow: serialized.workflow,
      p_correlation_id: serialized.correlationId,
    });
    const result = await (signal ? request.abortSignal(signal) : request);
    const row = Array.isArray(result.data) ? result.data[0] : result.data;
    const outcome =
      row && typeof row === 'object' && 'outcome' in row
        ? String((row as { outcome: unknown }).outcome)
        : '';
    if (result.error || !['queued', 'replayed'].includes(outcome))
      throw new AppError('integration_unavailable');
  }
}

type FailureCapture = (error: unknown, context: Readonly<Record<string, unknown>>) => void;

/** Analytics is best-effort after persistence; sink failures are logged but never rethrown. */
export async function trackWorkflowSafely(
  provider: AnalyticsProvider,
  event: AnalyticsEvent,
  capture: FailureCapture = captureOperationalError,
): Promise<void> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // Bound the wait even if a transport ignores cancellation.
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new AppError('integration_unavailable'));
        controller.abort();
      }, 1000);
    });
    await Promise.race([provider.track(event, controller.signal), deadline]);
  } catch (error) {
    try {
      capture(error, {
        organizationId: event.organizationId,
        correlationId: event.correlationId,
        operation: 'analytics.enqueue',
      });
    } catch {
      // Both sinks are secondary to the completed application write.
    }
  } finally {
    clearTimeout(timer);
  }
}

export async function trackSupabaseWorkflowSafely(
  client: AnalyticsRpcClient,
  event: AnalyticsEvent,
): Promise<void> {
  await trackWorkflowSafely(new SupabaseAnalyticsProvider(client), event);
}
