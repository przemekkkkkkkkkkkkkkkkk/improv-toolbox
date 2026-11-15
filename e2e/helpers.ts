import type { Page } from '@playwright/test';

/** English is selected by the Playwright web server's VITE_BUILD_LANG env. */
export async function setEnglish(page: Page) {
  void page;
}

/** Navigate to a route with English forced and the first-run intro tour dismissed. */
export async function goTo(page: Page, path: string) {
  await setEnglish(page);
  await page.addInitScript(() => localStorage.setItem('introSeen', '1'));
  // Pages are prerendered; wait for the client bundle so clicks aren't lost before hydration.
  await page.goto(path, { waitUntil: 'networkidle' });
}
