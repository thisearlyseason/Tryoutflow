'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function PanelUnavailable({ label }: { label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div>
      <p role="status">
        {pending ? `Loading ${label.toLowerCase()}…` : `${label} could not load.`}
      </p>
      <Button
        variant="secondary"
        busy={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        Retry {label.toLowerCase()}
      </Button>
    </div>
  );
}
