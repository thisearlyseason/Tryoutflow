import { signInAs } from './helpers/auth';
import { test, expect } from './helpers/fixtures';

test('workspace search submits with Enter and mobile More preserves sign-out', async ({
  page,
  scenario,
}) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await signInAs(page, scenario.users.owner, scenario.organizationSlug);
  const search = page.getByRole('textbox', { name: 'Find athletes, tryouts or pages' });
  await search.click();
  await search.pressSequentially(scenario.tryoutName);
  await expect(search).toHaveValue(scenario.tryoutName);
  const searchPath = `/app/${scenario.organizationSlug}/search`;
  await expect(
    page.getByRole('link', { name: /Search athletes, tryouts and evaluators/ }),
  ).toHaveAttribute('href', `${searchPath}?q=${encodeURIComponent(scenario.tryoutName)}`);
  await search.press('Enter');
  await expect(page).toHaveURL(
    (url) => url.pathname === searchPath && url.searchParams.get('q') === scenario.tryoutName,
  );
  await expect(page.getByRole('heading', { name: 'Search your organization' })).toBeVisible();
  await expect(page.getByRole('link', { name: scenario.tryoutName, exact: true })).toHaveAttribute(
    'href',
    `/app/${scenario.organizationSlug}/tryouts/${scenario.ids.tryout}/overview`,
  );
  await page.setViewportSize({ width: 320, height: 740 });
  const more = page.getByRole('button', { name: 'More navigation' });
  await more.click();
  const mobile = page.getByRole('navigation', { name: 'Mobile navigation' });
  await expect(mobile.getByRole('link', { name: 'Your account' })).toBeVisible();
  await expect(mobile.getByRole('link', { name: 'Search workspace' })).toBeVisible();
  await mobile.getByRole('button', { name: 'Close navigation' }).press('Escape');
  await expect(more).toBeFocused();
  await more.click();
  await mobile.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in$/u);
  await page.goto('/app');
  await expect(page).toHaveURL(/\/sign-in\?next=/u);
});

test('live coverage lists session placements and filters missing observations on a phone', async ({
  page,
  scenario,
}) => {
  await signInAs(page, scenario.users.owner, scenario.organizationSlug);
  const event = `/app/${scenario.organizationSlug}/tryouts/${scenario.ids.tryout}`;
  await page.goto(event + '/live');
  await page.getByRole('link', { name: 'Open athlete × evaluator coverage' }).click();
  await expect(page.getByRole('heading', { name: 'Evaluation coverage' })).toBeVisible();
  await expect(page.getByRole('article').first()).toBeVisible();
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByRole('link', { name: 'Missing observations' }).click();
  await expect(page).toHaveURL(/coverage\?filter=missing$/);
  await expect(page.getByRole('heading', { name: /Missing observations \(/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goto(event + '/reports/decision-packet');
  await page.getByRole('link', { name: 'Resolve missing observations' }).click();
  await expect(page.getByRole('heading', { name: 'Evaluation coverage' })).toBeVisible();
});
