import { test, expect } from '@playwright/test';
import { goTo } from './helpers';

test.describe('Harold Format Page', () => {
  test.beforeEach(async ({ page }) => {
    await goTo(page, '/harold');
  });

  test('shows Harold-related content', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Harold/i })).toBeVisible();
  });

  test('renders multiple sections of Harold info', async ({ page }) => {
    await expect(page.getByRole('main').getByText(/^Round \d$/)).toHaveCount(3);
  });

  test('Harold content has meaningful text', async ({ page }) => {
    const text = page.locator('p').filter({ hasText: /\w{5,}/ }).first();
    await expect(text).toBeVisible();
  });
});
