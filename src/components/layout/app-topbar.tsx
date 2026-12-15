'use client';

import { BookOpen, Search, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { NavigationGroup } from '../../modules/organizations/components/app-navigation-model';

/** Search the current user's available workspace pages without exposing restricted routes. */
export function AppTopbar({
  groups,
  organization,
  roleLabel,
}: {
  groups: readonly NavigationGroup[];
  organization: { name: string; slug: string };
  roleLabel: string;
}) {
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  // A fast user or browser can populate the server-rendered field before hydration.
  useEffect(() => {
    if (input.current?.value) setQuery(input.current.value);
  }, []);
  const term = query.trim();
  const searching = Boolean(term);
  useEffect(() => {
    if (!searching) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !input.current?.form?.contains(event.target))
        setQuery('');
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [searching]);
  const roles = roleLabel.split(' · ');
  const guideAudience = roles.some((role) => ['Owner', 'Administrator', 'Director'].includes(role))
    ? 'coaches'
    : roles.includes('Evaluator')
      ? 'evaluators'
      : roles.includes('Check-in')
        ? 'checkin'
        : roles.includes('Reviewer')
          ? 'reviewers'
          : groups.some((group) => group.items.some((item) => item.href.endsWith('/scouting')))
            ? 'scouting'
            : 'coaches';
  const items = groups
    .flatMap((group) => group.items)
    .filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <header className="app-topbar">
      <form
        role="search"
        action={`/app/${organization.slug}/search`}
        className="workspace-search"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget)
            setQuery('');
        }}
        onSubmit={(event) => {
          if ((input.current?.value.trim().length ?? 0) < 2) event.preventDefault();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setQuery('');
            input.current?.focus();
          }
        }}
      >
        <Search aria-hidden="true" size={17} />
        <input
          aria-label="Find athletes, tryouts or pages"
          ref={input}
          name="q"
          maxLength={120}
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Find athletes, tryouts or pages…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {query.trim() && (
          <nav aria-label="Workspace search results" className="workspace-search-results">
            {term.length >= 2 ? (
              <Link
                prefetch={false}
                href={`/app/${organization.slug}/search?q=${encodeURIComponent(term)}`}
                onClick={() => setQuery('')}
              >
                Search athletes, tryouts and evaluators →
              </Link>
            ) : (
              <p>Enter at least two characters to search records.</p>
            )}
            {items.length ? (
              items.map((item) => (
                <Link
                  key={item.href}
                  aria-label={item.accessibleLabel}
                  href={item.href}
                  prefetch={false}
                  onClick={() => setQuery('')}
                >
                  <span>{item.label}</span>
                  <small>{item.accessibleLabel ?? 'Workspace page'}</small>
                </Link>
              ))
            ) : (
              <p>No pages found. Try another name.</p>
            )}
          </nav>
        )}
      </form>
      <div className="topbar-identity">
        <Link
          href={`/how-to?audience=${guideAudience}`}
          prefetch={false}
          className="topbar-help-link inline-flex min-h-11 items-center gap-1 rounded px-2 text-xs font-bold"
          aria-label="How to use TryoutFlow"
        >
          <BookOpen size={17} aria-hidden="true" />
          <span>How to</span>
        </Link>
        <span>
          {organization.name}
          <small>{roleLabel}</small>
        </span>
        <Link aria-label="Your account" href={`/app/${organization.slug}/account`} prefetch={false}>
          <UserRound aria-hidden="true" size={19} />
        </Link>
      </div>
    </header>
  );
}
