import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('WCAG 2.2 AA accessibility suite', () => {
  test('passes axe WCAG checks across onboarding and all five main views in light, dark, and Hindi', async ({
    page,
  }) => {
    await page.goto('/');

    // Onboarding light mode (English)
    const onboardResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(onboardResults.violations).toEqual([]);

    // Complete 60-second onboarding
    await page.getByLabel(/I agree to store/i).check();
    await page.getByRole('button', { name: /See today’s 3-action plan/i }).click();

    await expect(page.getByRole('heading', { name: /Today’s 3-action plan/i })).toBeVisible();

    const views = [
      { navName: 'Today', heading: /Today’s 3-action plan/i },
      { navName: 'Indoor Coach', heading: /Indoor Air Coach/i },
      { navName: 'Family Safety', heading: /Family Safety Mode/i },
      { navName: 'Ask Saans', heading: /Ask Saans/i },
      { navName: 'Community', heading: /Community Mode/i },
    ];

    for (const view of views) {
      await page.getByRole('button', { name: view.navName, exact: true }).click();
      await expect(page.getByRole('heading', { name: view.heading })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations).toEqual([]);
    }

    // Switch to Dark Mode + 200% text scaling + Hindi and verify Today screen passes axe
    await page.getByRole('button', { name: /Dark mode/i }).click();
    await page.getByLabel(/Text size/i).selectOption('200');
    await page.getByRole('button', { name: /Language: हिंदी/i }).click();

    await page.getByRole('button', { name: 'आज', exact: true }).click();
    await expect(page.getByRole('heading', { name: /आज की 3-कदम योजना/i })).toBeVisible();

    const darkHiResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(darkHiResults.violations).toEqual([]);
  });
});
