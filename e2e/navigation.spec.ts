import { test, expect } from '@playwright/test';
import { goTo } from './helpers';

test.describe('Bottom navigation', () => {
  test('renders 4 navigation tabs', async ({ page }) => {
    await goTo(page, '/');
    const nav = page.getByRole('navigation');
    await expect(nav).toBeVisible();
    const buttons = nav.getByRole('button');
    await expect(buttons).toHaveCount(4);
    for (const name of ['Main', 'Warmup', 'Community', 'More']) {
      await expect(nav.getByRole('button', { name })).toBeVisible();
    }
  });

  test('navigates to /warmup via tab', async ({ page }) => {
    await goTo(page, '/');
    const nav = page.getByRole('navigation');
    await nav.getByRole('button', { name: 'Warmup' }).click();
    await expect(page).toHaveURL(/\/warmup/);
    await expect(page.getByRole('heading', { name: 'Warmup Generator' })).toBeVisible();
  });

  test('navigates to /community via tab', async ({ page }) => {
    await goTo(page, '/');
    const nav = page.getByRole('navigation');
    await nav.getByRole('button', { name: 'Community' }).click();
    await expect(page).toHaveURL(/\/community/);
  });

  test('home link in header navigates to /', async ({ page }) => {
    await goTo(page, '/wheel');
    await page.locator('header a').first().click();
    await expect(page).toHaveURL('/');
  });

  test('header shows app title', async ({ page }) => {
    await goTo(page, '/');
    await expect(page.locator('header').getByRole('link', { name: 'Home' })).toContainText('Improv Toolbox');
  });

  test('language toggle button is present', async ({ page }) => {
    await goTo(page, '/');
    const langBtn = page.getByRole('combobox', { name: 'Language' });
    await expect(langBtn).toBeVisible();
  });
});

test.describe('Deep link routing', () => {
  // DrawStage pages (stage: true) show their title as a masthead paragraph, not a heading.
  const routes: Array<{ path: string; heading: string; stage?: boolean }> = [
    { path: '/wheel',      heading: 'Archetype Wheel' },
    { path: '/scene',      heading: 'Random Scene' },
    { path: '/warmup',     heading: 'Warmup Generator' },
    { path: '/facts',      heading: 'Improv Facts' },
    { path: '/timer',      heading: 'Workshop Timer' },
    { path: '/character',  heading: 'Character Builder' },
    { path: '/suggestions',heading: 'Audience Suggestions', stage: true },
    { path: '/formats',    heading: 'Format Library' },
    { path: '/reflection', heading: 'Reflection Prompts', stage: true },
    { path: '/soundscape', heading: 'Soundscape' },
    { path: '/status',     heading: 'Status Randomizer' },
    { path: '/spine',      heading: 'Story Spine' },
    { path: '/jam',        heading: 'Jam Caller Board' },
    { path: '/monologue',  heading: 'Monologue Seeds', stage: true },
    { path: '/constraints',heading: 'Scene Constraint Cards', stage: true },
    { path: '/metronome',  heading: 'BPM Metronome' },
    { path: '/contact',    heading: 'Contact' },
  ];

  for (const { path, heading, stage } of routes) {
    test(`${path} renders correct heading`, async ({ page }) => {
      await goTo(page, path);
      const title = stage
        ? page.getByRole('main').getByText(heading, { exact: true })
        : page.getByRole('heading', { name: heading });
      await expect(title).toBeVisible();
    });
  }
});
