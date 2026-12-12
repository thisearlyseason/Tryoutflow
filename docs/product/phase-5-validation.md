# Phase 5 validation

Local verification on December 9–11, 2026 covers the event desk, check-in, evaluation and roster workflows. Fixtures use synthetic clubs and athletes. A browser project named Mobile Safari runs WebKit with iPhone settings. Desktop Safari coverage likewise uses WebKit. Neither exercises a signed native app on physical hardware.

## Findings and corrections

- **Check-in search.** Mobile WebKit reached the search screen and submitted an empty query after the tester entered an athlete name. The search now reads the actual field at submission. The same form supports Enter and the Search button. Both browser projects passed search, number conflict, ambiguous-response retry, duplicate check-in and placement contention.
- **Enlarged text.** At a 320 px viewport with the root text size doubled, the multiple-event dashboard measured 475 px wide. Recent activity and setup progress now wrap within their cards. A regression test checks the document width. A separate 768 px check also found no content extending past the viewport.
- **Evaluator fixture.** The synthetic scoring action acknowledged a server save but supplied an empty draft on the next visit. This could erase the apparent result of a successful save in the test. The fixture now keeps acknowledged drafts isolated by test run, engine and registration. The production scoring API was unchanged.

## Repeat the checks

Run the repository's pinned Node and npm versions. Use Playwright's matching browser engines and an installed Chrome for the desktop event-desk project.

| Workflow                         | Command                                                                                                       | Acceptance criterion                                                                                                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Event desk                       | `npm run test:e2e:event-desk`                                                                                 | First event, returning event and event chooser expose the intended link. Enter follows it. The main content passes the automated accessibility scan. Enlarged text stays within 320 px. |
| Check-in                         | `npm run test:e2e:checkin`                                                                                    | Search, placement and safe retries work with mouse and keyboard on desktop and touch-sized WebKit.                                                                                      |
| Scoring                          | `npm run test:e2e:evaluation`                                                                                 | Navigation preserves edits. A device save survives reload and reconnect. Conflicts preserve both drafts until resolved.                                                                 |
| Roster review                    | `npm exec -- playwright test -c playwright.rosters.config.ts`                                                 | Decisions work with keyboard and pointer. Stale writes require review, counts remain truthful and finalization requires confirmation.                                                   |
| Setup wizard                     | `npm exec -- playwright test -c playwright.fixture.config.ts`                                                 | All seven steps, review and confirmation remain reachable without horizontal overflow.                                                                                                  |
| Application, contracts and build | `npm run test:unit`, `npm run test:contract`, `npm run test:marketing:production`                             | Verify application behavior, provider contracts and the production build's ten public routes.                                                                                           |
| Authenticated release checks     | See [the visual regression runbook](../runbooks/frontend-visual-regression.md) and `npm run test:integration` | Use the deterministic local Supabase stack for authenticated journeys, permissions and visual comparisons.                                                                              |

## Recorded results

All 40 browser cases passed on their final fixture runs: eight event-desk cases, two check-in cases, eight scoring cases, twenty roster cases and two wizard cases. Web and native type checks, lint, 147 provider-contract cases and the public-route production check passed.

The initial full unit run passed 1,701 of 1,744 cases. Of the 43 failures, 42 were in the database integration command-lock suite. This host lacked Docker and psql, and that suite also reported one unhandled psql launch error. The remaining failure was a timeout waiting for the release-lock test fixture. The test now reports an early child exit and gives its subprocess time to reach the lock. All 18 release-readiness tests passed in a separate run with a 30-second test timeout. All 59 database command-lock tests subsequently passed on December 11 in an isolated Linux VM with Docker, PostgreSQL tools and the pinned local Supabase stack.

The final full unit run in that environment passed all 1,744 tests across 162 files.

## Simulated usability checks

| Person and task                             | Observed outcome                                                                                                                                            |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First-time organizer preparing a tryout     | The first-event dashboard linked to creation. The wizard fixture covered seven steps, review and confirmation.                                              |
| Guardian checking a registration            | The family portal kept the linked registration visible when offers, schedule or registration options failed. Each failed section offered a retry.           |
| Volunteer finding an assigned check-in desk | Assigned-staff navigation tests covered event destinations. The check-in fixture accepted the athlete name with Enter and recovered from a number conflict. |
| Coach switching athletes at the rink        | Scoring tests covered previous and next athlete navigation, missing-score feedback, local draft recovery and server confirmation after reconnect.           |
| Administrator finalizing rosters            | Keyboard and pointer checks covered roster decisions, confirmation, stale writes and revision.                                                              |
| Reader using enlarged text or a keyboard    | The event chooser fit a 320 px viewport at doubled root text size. The primary link could be activated with Enter.                                          |

The December 11 follow-up passed all 14 cases across the participant recovery, assigned home and organization navigation suites. These are simulated tasks using fixtures. Observing people independently complete them would provide evidence about comprehension and speed.

## Database and authenticated checks

The duplicate-tryout fixture originally seeded an expired registration window and failed to publish its source event. Relative registration and session dates now keep the intended lifecycle valid. With that correction, all 2,877 database assertions across 101 files passed, along with all 227 integration tests.

The assigned-staff landing page now fetches a workspace when the user follows its link. Authenticated browser tests detected cancelled speculative requests from the landing page before this change. The branded journey test selects the Evaluate link in the main assignments area, where the user starts the task.

The visual suite uses one synthetic demo-owner login per run across worker restarts. The runner keeps the session in a private temporary directory and removes it at teardown. Anonymous visual tests still open their own signed-out contexts.

The visual review compared 15 changed screenshots with their previous baselines and refreshed them for the revised navigation, dashboard and event workflows. All 12 visual tests passed in two subsequent comparisons, including the standard local port. All 31 native component tests passed.

The full authenticated run passed 169 of 170 cases. In the remaining Mobile Safari scoring case, autosave confirmed the draft before the test could press Save. The revised scenario waits for server confirmation, checks each evaluator’s private note and verifies the director sees the exact 84.0000 aggregate. It passed on all five browser configurations in the targeted rerun.

## Field acceptance

**Android TalkBack — verified for the tested workflows** in Chrome on a physical Pixel 9 Pro XL using synthetic data.

| Workflow                   | Verified observation                                                                                                                                                                      |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parent registration lookup | The listener identified Ava’s event, registered status and helmet instruction in the family portal.                                                                                       |
| Volunteer check-in         | The event-desk link opened U15 check-in. In the interactive check-in fixture, the listener heard Ava Smith’s name and number 44 after the tester submitted the registration for check-in. |
| Evaluator scoring          | The listener heard “Saved on server” after the tester saved athlete #42’s draft and “Evaluation completed” after the tester finalized it.                                                 |

**Further TalkBack testing — deferred.** This includes independent volunteer check-in, independent evaluator scoring, error recovery and further investigation of the U15 destination-heading announcement. Work on the project can proceed with the verified observations above.

**iPad VoiceOver — deferred.** A physical iPad was unavailable. VoiceOver focus and announcements have yet to be tested on iPad.

### Moderated field session

Use a synthetic club with a linked family registration, an assigned check-in desk and an evaluator session. Confirm the participant consents to observation. Ask each participant to work independently and record where they need a prompt.

| Participant        | Task prompt                                                                      | Evidence of completion                                                                                      |
| ------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Parent or guardian | Find your athlete’s registration and tell me what happens next.                  | Identifies the correct event and explains the displayed registration state.                                 |
| Organizer          | Find today’s desk and check in the assigned test athlete.                        | Finds the athlete, confirms the number and recognizes successful check-in.                                  |
| Evaluator          | Score the assigned athlete, leave a private note and return to verify your work. | Locates the athlete, distinguishes device and server save feedback, and retrieves the saved score and note. |

On physical iOS with VoiceOver and physical Android with TalkBack, have a screen-reader user complete the tasks using their usual gestures. Check what is spoken when navigating by heading, selecting a score, encountering a validation error, confirming a save and returning from a dialog. Record device, OS, browser or app version, assistive technology, task outcome, prompts, focus destination and the actual announcement at each failure. Use anonymous participant labels. Mark unobserved steps as pending.

### Pixel TalkBack observations

On a USB-connected Pixel 9 Pro XL in Chrome, the returning-event fixture exposed “Open check-in” beneath “U15 Fall Evaluations.” With TalkBack enabled, a scripted touch followed by a double-tap opened `/app/local/tryouts/u15/check-in`. The destination was the synthetic layout fixture. The spoken label, role and destination announcement still need listener confirmation. Independent participant completion was outside this run.

On a repeat with an eight-second pause between touch and activation, the listener reported, “It sounded like an address and tryouts.” Chrome reached the U15 check-in fixture. The listener did not distinguish the two announcements, so the spoken link label and destination announcement are still unconfirmed.

During a focus-only follow-up, a single injected touch unexpectedly opened check-in. After returning to the event desk, the tester used Tab and verified that Android reported keyboard focus on the link named “Open check-in.” The link remained focused without activation. The listener reported, “it gave the url and then check in.” This confirms the listener heard the action wording during the keyboard-focus sequence. The exact spoken label, link role and source of the URL announcement remain unverified.

In a separate activation check, Android reported keyboard focus on “Open check-in.” The tester pressed Enter and verified that Chrome opened the U15 check-in fixture. After activation, the listener reported, “It sounded like the URL first, then ‘open check in.’” The listener could identify the action wording. Whether TalkBack announced a distinct destination heading or moved focus to it remains unverified.

Four seconds after Enter on the Pixel, the TalkBack focus outline matched the bounds of Chrome’s full web content area. The heading “tryouts / u15 / check-in” occupied a smaller region near the top. Android confirmed accessibility focus in the destination Chrome window. This establishes the settled visual focus on the synthetic page. The immediate focus transition and spoken heading remain unverified.

When asked whether they heard “U15” or “heading” as the page opened, the listener answered yes. This confirms at least one of those cues was audible. The exact words and whether the full heading was spoken remain unconfirmed.

On the physical Pixel with TalkBack enabled, the tester submitted Ava Smith’s check-in in the interactive Fall ID Camp fixture. The page displayed “Ava Smith checked in. #44.” The listener confirmed hearing Ava Smith’s name and number 44 after submission. This verifies those two spoken details for a tester-operated check-in. The tester operated the controls during this run.

In the read-only family portal fixture on the physical Pixel, the listener used TalkBack with a prompted parent task. They correctly reported that Ava was registered for Fall ID Camp and should bring her helmet to the check-in desk. This verifies comprehension of the event, registration status and arrival instruction in the synthetic parent scenario.

On the physical Pixel with TalkBack enabled, the tester entered Skating 4/5, Compete 5/5 and a private test note for athlete #42 in the evaluator fixture. The status displayed “Saved on server” and “The server confirmed this draft.” The listener confirmed TalkBack said “Saved on server” after the tester entered the note.

After the tester activated “Complete evaluation” for athlete #42 on the Pixel, the button changed to “Evaluation completed” and became disabled. The listener confirmed TalkBack said “Evaluation completed.”
