import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const [path, heading, action, destination] of [
  ['', 'Prepare your first tryout', 'Create your first tryout', 'new'],
  ['/returning', 'U15 Fall Evaluations', 'Open check-in', 'u15/check-in'],
  ['/choose', 'Choose a tryout', 'U17 Fall Evaluations', 'u17/overview'],
] as const) {
  test(`event desk offers the correct action for ${heading}`, async ({ page }) => {
    await page.goto('/app/local/home' + path);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    const link = main.getByRole('link', { name: new RegExp(action) }).first();
    await expect(link).toHaveAttribute('href', '/app/local/tryouts/' + destination);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const audit = await new AxeBuilder({ page }).include('main').analyze();
    expect(audit.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)])).toEqual(
      [],
    );
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp('/tryouts/' + destination + '$'));
  });
}

test('keeps the event chooser within a narrow viewport with enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/app/local/home/choose');
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  await expect(page.getByRole('heading', { name: 'Choose a tryout' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
