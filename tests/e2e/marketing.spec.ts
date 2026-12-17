import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const routes = [
  ['/', /great athletes/i],
  ['/features', /one workflow/i],
  ['/for/teams', /one team/i],
  ['/for/clubs', /every team/i],
  ['/for/associations', /association/i],
  ['/pricing', /pricing/i],
  ['/demo', /fall tryouts/i],
  ['/how-to', /every step/i],
  ['/support', /tryoutflow support/i],
  ['/delete-account', /request tryoutflow account deletion/i],
  ['/privacy', /privacy/i],
  ['/terms', /terms/i],
] as const;

test.describe('indexable public marketing experience', () => {
  for (const [path, heading] of routes) {
    test(`${path} is semantic, accessible, responsive, and public`, async ({ page }) => {
      const authenticatedRequests: string[] = [];
      const consoleErrors: string[] = [];
      page.on('request', (request) => {
        const url = new URL(request.url());
        if (
          path === '/delete-account' &&
          url.pathname === '/api/account/deletion' &&
          request.method() === 'GET'
        )
          return;
        if (
          url.pathname.startsWith('/api/') ||
          url.hostname.includes('supabase') ||
          (path === '/demo' && url.pathname === '/start')
        ) {
          authenticatedRequests.push(request.url());
        }
      });
      if (path === '/delete-account') {
        await page.route('**/api/account/deletion', (route) =>
          route.fulfill({ status: 401, json: { error: 'unauthorized' } }),
        );
      }
      page.on('console', (message) => {
        if (
          path === '/delete-account' &&
          message.location().url.endsWith('/api/account/deletion') &&
          message.text().includes('401')
        )
          return;
        if (message.type() === 'error') consoleErrors.push(message.text());
      });
      page.on('pageerror', (error) => consoleErrors.push(error.message));

      await page.setViewportSize({ width: 375, height: 812 });
      const response = await page.goto(path);

      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(page.getByRole('main')).toBeVisible();
      await expect(page.getByRole('contentinfo')).toBeVisible();
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://marketing.tryoutflow.test${path}`,
      );
      await expect(page.locator('img:not([alt])')).toHaveCount(0);
      if (path === '/delete-account')
        await expect(
          page.getByRole('link', { name: 'Sign in to request account deletion' }),
        ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      // Evaluate settled colors after finite entrance animations.
      await page.evaluate(async () => {
        const animations = document
          .getAnimations()
          .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime));
        await Promise.allSettled(animations.map((animation) => animation.finished));
      });
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(authenticatedRequests).toEqual([]);
      expect(consoleErrors).toEqual([]);
      expect(violations.map((v) => [v.id, ...v.nodes.map((n) => n.target.join(' '))])).toEqual([]);
    });
  }

  test('navigation and calls to action work without a pointer', async ({ browserName, page }) => {
    await page.goto('/');

    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();

    const signIn = page.getByRole('link', { name: 'Sign in' });
    await signIn.focus();
    await expect(signIn).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/sign-in$/u);
  });

  test('proof, pricing, and legal status stay factual', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('link', { name: 'Try the demo', exact: true }).first(),
    ).toBeVisible();
    await expect(page.locator('body')).not.toContainText(
      /AI athlete selection|live The Squad|live Stripe/i,
    );

    await page.goto('/pricing');
    await expect(page.getByText('$14.99')).toBeVisible();
    await expect(page.getByText('$49.99')).toBeVisible();
    await expect(page.getByText('$34.99')).toBeVisible();
    await expect(page.getByText('Pro Monthly · USD / month', { exact: true })).toBeVisible();
    await expect(page.getByText('USD / month', { exact: true })).toBeVisible();
    await expect(page.getByText(/Pro Annual · \$149\.99 USD \/ year/)).toBeVisible();
    await expect(page.getByText(/or \$499\.99 USD \/ year/)).toBeVisible();

    await page.goto('/privacy');
    await expect(page.getByRole('main')).toContainText('access, correction, or deletion');
    await page.goto('/terms');
    await expect(page.getByRole('main')).toContainText(/effective December 17, 2026/i);
    await expect(page.getByRole('main')).toContainText(/cancellation takes effect/i);
    await expect(page.getByRole('main')).not.toContainText(
      /prelaunch draft|legal review and approval required/i,
    );
  });

  test('interactive targets stay at least 44px and motion respects user preference', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const targets = await page
      .locator('header a, header button, main a, main button, footer a, footer button')
      .evaluateAll((nodes) =>
        nodes
          .filter((node) => (node as HTMLElement).offsetParent !== null)
          .map((node) => ({
            name: node.textContent?.trim(),
            height: node.getBoundingClientRect().height,
            width: node.getBoundingClientRect().width,
            transitionDurationMs: (() => {
              const duration = getComputedStyle(node).transitionDuration;
              const value = Number.parseFloat(duration);
              return duration.endsWith('ms') ? value : value * 1000;
            })(),
          })),
      );
    expect(
      targets.every(({ height, width }) => height >= 43.9 && width >= 43.9),
      JSON.stringify(targets),
    ).toBe(true);
    expect(
      targets.every(({ transitionDurationMs }) => transitionDurationMs <= 0.011),
      JSON.stringify(targets),
    ).toBe(true);
  });
});

test('product tour respects reduced motion and returns keyboard focus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Product tour' });
  await trigger.click();
  const tour = page.getByRole('dialog', { name: 'TryoutFlow product tour' });
  await expect(tour.getByRole('button', { name: 'Play tour' })).toBeVisible();
  await expect(tour.getByRole('button', { name: 'Prepare' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.keyboard.press('ArrowRight');
  await expect(tour.getByRole('button', { name: 'Check in' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await tour.getByRole('button', { name: 'Decide' }).click();
  await tour.getByRole('button', { name: 'Replay tour' }).click();
  await tour.getByRole('button', { name: 'Pause tour' }).click();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
