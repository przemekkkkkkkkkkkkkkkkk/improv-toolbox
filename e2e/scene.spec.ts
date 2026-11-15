import { test, expect } from '@playwright/test';
import { goTo } from './helpers';

test.describe('Scene Generator', () => {
  test.beforeEach(async ({ page }) => {
    await goTo(page, '/scene');
  });

  test('shows heading and subtitle', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Random Scene' })).toBeVisible();
  });

  test('renders three main scene cards (location, relationship, situation)', async ({ page }) => {
    await expect(page.getByText('Regenerate all')).toBeVisible();
    // Each card has a regenerate button labelled with its category
    for (const name of ['Location', 'Relationship', 'Situation']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
  });

  test('regenerate-all button changes at least one card value', async ({ page }) => {
    const locCard = page.locator('p.font-medium').first();
    const before = await locCard.textContent();

    let changed = false;
    for (let i = 0; i < 10; i++) {
      await page.getByText('Regenerate all').click();
      const after = await locCard.textContent();
      if (after !== before) { changed = true; break; }
    }
    expect(changed).toBe(true);
  });

  test('individual regenerate changes only that card', async ({ page }) => {
    const cards = page.locator('p.font-medium');
    await expect(cards).toHaveCount(3);
    const beforeAll = await cards.allTextContents();

    // click first card's regenerate button
    await page.getByRole('button', { name: 'Location', exact: true }).click();
    const afterAll = await cards.allTextContents();

    // The other two cards should stay the same
    expect(afterAll[1]).toBe(beforeAll[1]);
    expect(afterAll[2]).toBe(beforeAll[2]);
  });

  test('genre filter buttons are shown', async ({ page }) => {
    await expect(page.getByText('Genre')).toBeVisible();
    for (const name of ['All', 'Comedy', 'Drama', 'Romantic', 'Thriller', 'Absurd', 'Historical']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
  });

  test('clicking a genre filter activates it', async ({ page }) => {
    const comedyBtn = page.getByRole('button', { name: 'Comedy', exact: true });
    await comedyBtn.click();
    await expect(comedyBtn).toHaveAttribute('aria-pressed', 'true');
  });

  test('show/hide extras toggle reveals mood and time period cards', async ({ page }) => {
    await page.getByRole('button', { name: 'Show era & mood' }).click();
    for (const name of ['Mood', 'Era']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
  });

  test('hide extras collapses back to 3 cards', async ({ page }) => {
    await page.getByRole('button', { name: 'Show era & mood' }).click();
    await page.getByRole('button', { name: 'Hide details' }).click();
    await expect(page.getByRole('button', { name: 'Mood', exact: true })).not.toBeVisible();
    await expect(page.getByRole('button', { name: 'Era', exact: true })).not.toBeVisible();
    await expect(page.locator('p.font-medium')).toHaveCount(3);
  });
});
