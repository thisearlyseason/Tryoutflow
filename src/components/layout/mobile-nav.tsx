'use client';

import { FeedbackButton } from '@/components/ui/button';

import { Ellipsis } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import type { NavigationGroup } from '../../modules/organizations/components/app-navigation-model';
import { flattenNavigation } from '../../modules/organizations/components/app-navigation-model';
import { NavigationLink } from './app-navigation';
import { OrganizationMark } from '../../modules/organizations/components/organization-mark';

export function MobileNav({
  groups,
  items: legacyItems,
  organization,
  pathname = '',
  roleLabel,
}: {
  groups?: readonly NavigationGroup[];
  items?: readonly Readonly<{ href: string; label: string }>[];
  organization?: Readonly<{ name: string; slug: string; logoUrl?: string }>;
  pathname?: string;
  roleLabel?: string;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!moreOpen) return;
    function outside(event: Event) {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) setMoreOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [moreOpen]);
  if (legacyItems) {
    return (
      <nav aria-label="Primary navigation" className="mobile-nav-bar">
        {legacyItems.map((item) => (
          <Link
            className="app-nav-link min-h-[var(--target-mobile)] min-w-[var(--target-mobile)]"
            href={item.href}
            key={item.href}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    );
  }
  if (!groups || !organization || !roleLabel) return null;
  const items = flattenNavigation(groups);
  const priority = groups.some((group) => group.id === 'overview')
    ? ['home', 'tryouts', 'athletes']
    : ['evaluate', 'check-in', 'live', 'rankings', 'scouting', 'performance', 'rosters', 'reports'];
  const primaryItems = priority
    .flatMap((segment) => items.filter((item) => item.href.endsWith('/' + segment)))
    .slice(0, 3);
  const primaryHrefs = new Set(primaryItems.map(({ href }) => href));
  const moreGroups = groups
    .map((group) => ({
      ...group,
      items: group.items.filter(({ href }) => !primaryHrefs.has(href)),
    }))
    .filter(({ items: groupItems }) => groupItems.length > 0);
  const close = () => {
    setMoreOpen(false);
    trigger.current?.focus();
  };
  return (
    <nav aria-label="Mobile navigation" className="mobile-navigation">
      <div className="mobile-organization">
        <OrganizationMark name={organization.name} logoUrl={organization.logoUrl} />
        <span className="mobile-workspace-identity">
          <strong>{organization.name}</strong>
          <small>{roleLabel}</small>
        </span>
      </div>
      <div className="mobile-nav-bar">
        {primaryItems.map((item) => (
          <NavigationLink item={item} key={item.href} pathname={pathname} />
        ))}
        <div
          ref={menu}
          className="mobile-more"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && moreOpen) close();
          }}
        >
          <FeedbackButton
            ref={trigger}
            aria-controls={moreOpen ? 'mobile-more-panel' : undefined}
            aria-expanded={moreOpen}
            aria-label="More navigation"
            className="app-nav-link"
            onClick={() => setMoreOpen((open) => !open)}
            type="button"
          >
            <Ellipsis aria-hidden="true" size={17} />
            <span>More</span>
          </FeedbackButton>
          {moreOpen ? (
            <div
              className="mobile-more-panel"
              id="mobile-more-panel"
              onClick={(event) => {
                if (event.target instanceof Element && event.target.closest('a'))
                  setMoreOpen(false);
              }}
            >
              <div className="mobile-more-heading">
                <strong>More</strong>
                <FeedbackButton
                  aria-label="Close navigation"
                  className="mobile-more-close"
                  onClick={close}
                  type="button"
                >
                  ×
                </FeedbackButton>
              </div>
              <div className="mobile-workspace-actions">
                {!items.some((item) => item.href.endsWith('/search')) && (
                  <Link prefetch={false} href={`/app/${organization.slug}/search`}>
                    Search workspace
                  </Link>
                )}
                {!items.some((item) => item.href.endsWith('/account')) && (
                  <Link prefetch={false} href={`/app/${organization.slug}/account`}>
                    Your account
                  </Link>
                )}
              </div>
              {moreGroups.map((group) => (
                <section
                  aria-labelledby={`mobile-nav-${group.id}`}
                  className="mobile-more-group"
                  key={group.id}
                >
                  <h2 id={`mobile-nav-${group.id}`}>{group.label}</h2>
                  {group.items.map((item) => (
                    <NavigationLink item={item} key={item.href} pathname={pathname} />
                  ))}
                </section>
              ))}
              <form action="/auth/sign-out" method="post">
                <FeedbackButton className="button-quiet" type="submit">
                  Sign out
                </FeedbackButton>
              </form>
            </div>
          ) : null}
        </div>
      </div>
    </nav>
  );
}
