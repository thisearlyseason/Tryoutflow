# Product reliability and design verification

Local verification on September 15, 2026. The work prioritizes the functioning SaaS, followed by a coordinated visual update. Production and external providers were not changed.

## Functional repairs

- **Configured rubrics reach the evaluator.** The local public wizard command had reverted to the older implementation, which ignored the editor's criteria array and created a single default Overall criterion. Migration `202609150138` restores delegation to the existing versioned setup command. The repaired browser journey creates a named criterion, saves it, publishes the tryout, scores that criterion, and verifies its ranking. Historical rubric and evaluation data are preserved.
- **Rankings keep the workflow connected.** Athlete search is available outside the advanced-filter disclosure, while submitting the same search/filter form. The rankings page again exposes the onward action to build rosters and the return to the tryout overview.
- **Page structure is accessible.** Evaluation and roster screens now have a main heading and correctly ordered section headings; the athlete dossier's overview sections also follow its main heading. The audit history section has a valid accessible name, and the evaluator profile identifies its organization.
- **Operational navigation avoids unnecessary background loads.** Expensive authenticated links on the inspected event, evaluator and dossier surfaces load when followed, consistent with the existing application convention. This removes observed canceled speculative requests without suppressing errors in the browser monitor.
- **Integration tests do not depend on a pristine demo.** Seed and outbox tests now create empty, run-owned local databases with the current schema. Existing demo data and queued jobs no longer alter fixture expectations. The guarded runner validates the local endpoint and cleans up those databases. Assertions remain intact.
- **Mobile tests use a stable runtime.** The evaluation fixture now builds and starts in production mode. Development hot refresh had interrupted offline navigation and two-tab conflict tests; all eight pass with the production runtime and the same assertions.

## Visual changes

- Solid navy, cobalt and lime anchor the signed-in workspace, with larger typography and a clear selected navigation state.
- The dashboard uses the project's existing licensed sports photograph, responsive image delivery and a contrasting primary metric. The image is decorative and does not represent an organization's athletes.
- Tryout cards show their configured sport, an actual update date, readable actions and status accents. Their responsive grid provides room for longer names and controls.
- Athlete dossiers have a stronger identity panel, framed portrait or initials, distinct selected tabs and clear numerical summaries.
- Shared cards have restrained depth; the top bar uses subtle translucency. Hover and press motion is limited to suitable pointer devices and respects reduced motion. No animation dependency was added.
- Existing live Athlete Profile radar behavior, canonical weighted totals, peer-average scope and draft synchronization remain part of the evaluation workflow.

## Verification

All final checks below passed. Logs are in `output/playwright/product-polish-20260915/`.

| Check                          | Result / evidence                                                                                                                             |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Production app browser suite   | 68 passed: 34 Chromium and 34 WebKit (`browser-final.log`)                                                                                    |
| Mobile evaluation suite        | 8 passed: 4 Mobile Chrome and 4 Mobile Safari, using the production fixture (`mobile-evaluation-production.log`)                              |
| Unit suite                     | 1,356 passed, 125 files (`unit-final.log`)                                                                                                    |
| Integration suite              | 223 passed, 35 files (`integration-final.log`)                                                                                                |
| Versioned setup database suite | 70 assertions passed with rollback (`versioned-setup-db.log`)                                                                                 |
| TypeScript and ESLint          | Passed (`typecheck-final.log`, `lint-final.log`)                                                                                              |
| Formatting / whitespace        | Changed-file Prettier and `git diff --check` passed                                                                                           |
| Layout and accessibility       | Home, tryouts and athlete dossier checked at 320, 390, 768 and 1440px: no document overflow and no axe violations (`visual-matrix-final.log`) |

The existing full browser suite exercises onboarding, rubric configuration, guardian registration, check-in numbering, independent evaluator scores and exact aggregates, offline reload/reconnect, comparison and ties, stale concurrent roster writes, roster finalization/revision, message batching, sanitized downloads, role denial, platform administration, keyboard operation, touch targets and reduced motion. Billing and integration tests use their explicit local fake providers; they do not prove live payment or email delivery.

## Review artifacts

- [Home, desktop](../../output/playwright/product-polish-20260915/home-1440.png)
- [Home, phone](../../output/playwright/product-polish-20260915/home-390.png)
- [Tryouts, desktop](../../output/playwright/product-polish-20260915/tryouts-1440.png)
- [Athlete dossier, desktop](../../output/playwright/product-polish-20260915/athletes-1440.png)
- [Athlete dossier, phone](../../output/playwright/product-polish-20260915/athletes-390.png)
- [Radar and scoring verification](athlete-profile-verification-2026-09-15.md)

## Release boundary

These are local implementation and test results. Migration `202609150138` was applied only to the existing local database. Its pre-existing migration ledger drift was not reset or marked repaired. A release must reconcile the actual target schema and apply the pending migrations, including the Athlete Profile average RPC, through the normal release process. No production database, website, payment provider or messaging provider was modified.

The current rubric editor retains its existing 1–5 and 1–10 persistence contract. The reusable radar chart additionally accepts 0–100 data; this visual work does not expand the database scale contract or replace the scoring engine.

## December 9 update — assigned staff and family recovery

- Staff navigation uses event names returned by the signed-in, organization-scoped tryout query. Only active assignments contribute destinations. If a name is unavailable, the link uses “Assigned event” with a number when needed. Configuration access remains unchanged for reviewers.
- The family portal verifies the linked workspace first. Offers, session schedules, and additional registration options then load independently. A failed section offers a read-only retry that refreshes the route and preserves unaffected client state.
- Non-owners receive guidance to contact their organization owner for billing changes. Store purchases and restoration remain owner-managed.
- The mobile layout fixture at `/staff-recovery` shows two assigned desks with synthetic data. For regression coverage, run the organization navigation tests, the participant recovery tests, and the native workspace and billing suites. A fixture run does not verify production permissions, provider transactions, or physical devices.

## Event desk and navigation

- Organization home distinguishes a confirmed first event, one draft or published event, several open events, and a completed season. Only a single open event gets a suggested next action. The action comes from the same saved journey used on the event overview. If the recommendation cannot load, the event overview remains available. Missing data must never imply a first event.
- Members see destinations derived from their authorized assignments and scouting access. Mobile primary actions prioritize operational work. All remaining authorized destinations, including owner billing, remain in More. Imports and duplicate review live in the athlete directory under Directory tools.
- The overview keeps completed stages available through expandable summaries. Event review, roster finalization, export, and communication retain their existing permissions and routes.
- Synthetic layout previews in the mobile layout fixture are available at `/app/local/home`, `/app/local/home/returning`, and `/app/local/home/choose`. These routes belong only to the fixture. Production visual baselines require a separate run with the deterministic database and the documented visual regression process.

The [Event desk design guide](event-desk-design.md) records the visual treatment for the dashboard, tryout overview, check-in, scorecard, and roster review.

## Event operations and evaluator resumption

Event notices and fees now read the requested event, the authorized athlete selector, that event’s notices, and that event’s ledger. The selector still includes athletes who have not registered for the event. Each event read is scoped to the organization. The existing talent entitlement, membership, manager-role, and database access checks remain in place. A read error must not display a zero balance or a misleading empty ledger.

The repeatable comparison in `tests/unit/talent/event-operations.test.ts` uses 2,400 synthetic athletes and 3,600 synthetic performance results. The previous read path issued 16 data requests and returned 382,249 serialized JSON bytes. The event-specific loader issued 6 and returned 134,774 bytes. These figures exclude common authorization reads, network headers, and compression. They measure fixture data volume, not production latency. The test also checks that an event ledger with more than 1,000 entries includes its later page.

The evaluator session suggests the single unfinished, assigned scorecard when one exists. Otherwise it follows the assigned queue. It does not open or save a scorecard automatically. Completed and locked scorecards are excluded. Device-only and server-confirmed saves remain distinct.

In a local Chrome layout fixture, the dashboard’s onboarding photo transferred 27,978 encoded response bytes on a 1440 px first-event view. At 390 px it made no request. Returning views at both sizes also made no request. The existing image loading behavior was retained.

The local evaluation fixture passed the conflict and offline recovery browser test with an emulated iPhone in WebKit and an emulated Pixel in Chrome. The test verifies that a device-saved scorecard survives reload and that reconnecting sends one mutation before the interface confirms a server save. Physical-device behavior and production response times remain unmeasured.
