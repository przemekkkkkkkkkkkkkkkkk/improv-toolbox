import { test, expect } from '@playwright/test';
import { goTo } from './helpers';

test.describe('Character Builder', () => {
  test.beforeEach(async ({ page }) => {
    await goTo(page, '/character');
  });

  test('shows heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Character Builder' })).toBeVisible();
  });

  test('shows six trait sections', async ({ page }) => {
    for (const label of ['Occupation', 'Want / need', 'Physical quirk', 'Speech pattern', 'Emotional baseline', 'Status']) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
  });

  test('all traits have non-empty values', async ({ page }) => {
    // Each trait card has a <p> with the translated text
    const traitValues = page.locator('p[class*="leading-snug"]');
    await expect(traitValues).toHaveCount(5); // status is a bar, not text
    for (let i = 0; i < 5; i++) {
      await expect(traitValues.nth(i)).not.toBeEmpty();
    }
  });

  test('"New character" button changes at least one trait', async ({ page }) => {
    const first = page.locator('p[class*="leading-snug"]').first();
    const before = await first.textContent();

    let changed = false;
    for (let i = 0; i < 15; i++) {
      await page.getByRole('button', { name: 'New character' }).click();
      const after = await first.textContent();
      if (after !== before) { changed = true; break; }
    }
    expect(changed).toBe(true);
  });

  test('individual reroll buttons exist for each trait', async ({ page }) => {
    for (const label of ['Occupation', 'Want / need', 'Physical quirk', 'Speech pattern', 'Emotional baseline', 'Status']) {
      await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
    }
  });

  test('individual reroll changes only that trait', async ({ page }) => {
    // Read all traits
    const traits = page.locator('p[class*="leading-snug"]');
    await expect(traits).toHaveCount(5);
    const allBefore = await traits.allTextContents();
    // Click the first individual reroll (Occupation)
    await page.getByRole('button', { name: 'Occupation', exact: true }).click();
    const allAfter = await traits.allTextContents();
    // Other traits should remain the same
    for (let i = 1; i < allBefore.length; i++) {
      expect(allAfter[i]).toBe(allBefore[i]);
    }
  });

  test('status shows a number between 1 and 10', async ({ page }) => {
    const statusVal = page.getByRole('main').getByText(/^\d+$/);
    const text = await statusVal.textContent();
    const num = parseInt(text ?? '');
    expect(num).toBeGreaterThanOrEqual(1);
    expect(num).toBeLessThanOrEqual(10);
  });
});
