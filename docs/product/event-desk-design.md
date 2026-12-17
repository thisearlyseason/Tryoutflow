# TryoutFlow operational screens

## Identity and hierarchy

Use the existing TF mark and application fonts. The highest-emphasis surface contains the current task or athlete. The ink background uses `--desk-ink` with light text and a orange action or bib. Use the existing semantic tokens for warning, success, error, and ordinary controls. Keep status text visible in every state.

On the dashboard, keep the event and its primary action above program-wide totals. Use photography for first-event onboarding. Related counts use the shared `SummaryCounts` component, a titled definition list with tabular numerals. It becomes two columns below 600 px. Totals retain their scope in the section heading.

## Event workflows

- **Overview.** Give the recommended action one ink panel and a labeled orange link. Keep the full journey below. Completed stages can expand to reveal their actions.
- **Check-in.** Give search a distinct surface. Keep the athlete, division, available guardian name, bib assignment, and check-in state in the result row. Use the Registration ID disclosure for disambiguation. Keep keyboard access and a 44 px minimum target.
- **Scorecard.** Keep the blind or named identity supplied by the server, a level bib number, and scored criteria together. Preserve the live save announcement. Only a server-confirmed save uses the success border. Offline, device-only, and uncertain outcomes retain their distinct wording.
- **Rosters.** Show revision and draft or finalized state before the selection summary. Keep all four counts visible, including zero. Keep the existing confirmation before finalization.

## Layout checks

Inspect at phone, tablet, and desktop widths. Verify keyboard focus against ink surfaces, disclosure operation, readable totals at enlarged text sizes, and score controls above the save dock. Treat automated contrast checks as one part of accessibility review. Use synthetic data for previews.

Foundations live in `src/app/theme.css`, screen styles in `src/app/sports-workspace.css`, and shared counts in `src/components/ui/summary-counts.tsx`. Use the mobile-layout, checkin, evaluation, and rosters fixtures for visual iteration. The authenticated release screenshot process is documented in [the visual regression runbook](../runbooks/frontend-visual-regression.md).
