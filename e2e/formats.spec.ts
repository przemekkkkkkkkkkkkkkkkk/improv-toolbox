import { test, expect, type Page } from '@playwright/test';
import { goTo } from './helpers';

test.describe('Format Library', () => {
  test.beforeEach(async ({ page }) => {
    await goTo(page, '/formats');
  });

  test('shows heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Format Library' })).toBeVisible();
  });

  // Each format card is titled by a level-3 heading.
  const cards = (page: Page) => page.getByRole('main').getByRole('heading', { level: 3 });

  test('displays a list of formats', async ({ page }) => {
    await expect(cards(page).first()).toBeVisible();
    expect(await cards(page).count()).toBeGreaterThan(3);
  });

  test('difficulty filter buttons are visible', async ({ page }) => {
    for (const label of ['All levels', 'Beginner', 'Intermediate', 'Advanced']) {
      await expect(page.getByRole('button', { name: label })).toBeVisible();
    }
  });

  test('filtering by Beginner reduces the list', async ({ page }) => {
    await expect(cards(page).first()).toBeVisible();
    const allCount = await cards(page).count();
    await page.getByRole('button', { name: 'Beginner' }).click();
    await expect(page.getByRole('button', { name: 'Beginner' })).toHaveAttribute('aria-pressed', 'true');
    const filteredCount = await cards(page).count();
    expect(filteredCount).toBeLessThan(allCount);
    expect(filteredCount).toBeGreaterThan(0);
  });

  test('filtering then resetting to All restores full list', async ({ page }) => {
    await expect(cards(page).first()).toBeVisible();
    const allCount = await cards(page).count();
    await page.getByRole('button', { name: 'Advanced' }).click();
    await page.getByRole('button', { name: 'All levels' }).click();
    await expect(cards(page)).toHaveCount(allCount);
  });

  test('clicking a format card opens detail view', async ({ page }) => {
    // Click the first format card
    await page.locator('[class*="cursor-pointer"]').first().click();
    // A detail view or expanded section should appear (e.g. rules / close button)
    await expect(
      page.getByRole('button', { name: /close|✕|×/i }).or(page.getByText(/Players|players/)).first()
    ).toBeVisible();
  });
});
