'use client';
import { Suspense, useActionState, useState } from 'react';
import { normalizeOrganizationSlug } from '../domain/organization';
import { FIELD_EXAMPLES } from '../../../components/forms/field-examples';
import { Button } from '../../../components/ui/button';
import { FormField } from '../../../components/ui/form-field';
import { Input } from '../../../components/ui/input';
import { TimezonePicker } from './timezone-picker';
import { StartPlan } from './start-plan';
import { StartErrorMessage } from './start-error-message';
export function StartForm({
  action,
}: {
  action: (previous: string, data: FormData) => Promise<string>;
}) {
  const [error, submit, pending] = useActionState(action, '');
  const [name, setName] = useState('');
  const [customSlug, setCustomSlug] = useState<string>();
  const slug = customSlug ?? normalizeOrganizationSlug(name).slice(0, 63).replace(/-$/, '');
  return (
    <form action={submit}>
      <Suspense fallback={null}>
        <StartErrorMessage code={error} />
      </Suspense>
      <Suspense fallback={null}>
        <StartPlan />
      </Suspense>
      <FormField htmlFor="name" label="Organization name" required>
        {({ describedBy }) => (
          <Input
            aria-describedby={describedBy}
            id="name"
            autoComplete="organization"
            maxLength={160}
            value={name}
            onChange={(event) => setName(event.target.value)}
            name="name"
            placeholder={FIELD_EXAMPLES.organizationName}
            required
          />
        )}
      </FormField>
      <FormField
        description="Use 3–63 lowercase letters, numbers or hyphens. This is not your public website."
        htmlFor="slug"
        label="Your TryoutFlow workspace address"
        required
      >
        {({ describedBy }) => (
          <Input
            aria-describedby={describedBy}
            id="slug"
            autoCapitalize="none"
            spellCheck={false}
            minLength={3}
            maxLength={63}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="Use lowercase letters and numbers separated by single hyphens."
            value={slug}
            onChange={(event) => setCustomSlug(event.target.value)}
            aria-invalid={(error === 'slug_conflict' && !pending) || undefined}
            name="slug"
            placeholder={FIELD_EXAMPLES.organizationName.toLowerCase().replaceAll(' ', '-')}
            required
          />
        )}
      </FormField>
      <p className="workspace-address-preview">/app/{slug || 'your-workspace'}</p>
      <FormField
        description="Start typing to search timezones. Choose the one your events use."
        htmlFor="timezone"
        label="Timezone"
        required
      >
        {({ describedBy }) => <TimezonePicker describedBy={describedBy} />}
      </FormField>
      <Button className="mt-2 w-full" type="submit">
        {pending ? 'Creating organization…' : 'Create organization'}
      </Button>
    </form>
  );
}
