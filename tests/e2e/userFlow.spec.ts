import { expect, test } from '@playwright/test';

test.describe('Saans end-to-end user flow', () => {
  test('onboarding -> Today plan -> Indoor CADR -> Family Safety -> Chat -> Diary -> Offline -> Privacy delete', async ({
    page,
    context,
  }) => {
    await page.goto('/');

    // 1. Onboarding consent validation and selection
    await page.getByRole('button', { name: /See today’s 3-action plan/i }).click();
    await expect(page.getByRole('alert')).toContainText(/privacy consent/i);

    await page.getByRole('button', { name: /Delhi — Rohini/i }).click();
    await page.getByLabel(/Someone in our home has asthma/i).check();
    await page.getByLabel(/I agree to store/i).check();
    await page.getByRole('button', { name: /See today’s 3-action plan/i }).click();

    // 2. Today screen: AQI, 3 actions, Why expander, Smog Diary log
    await expect(page.getByRole('heading', { name: /Today’s 3-action plan/i })).toBeVisible();
    await expect(page.getByText(/Delhi \(Rohini\)/i)).toBeVisible();

    const whySummary = page.getByText(/Why this advice\?/i).first();
    await whySummary.click();
    await expect(page.getByText(/Deterministic formula inputs/i).first()).toBeVisible();

    await page
      .getByRole('button', { name: /Log today in Smog Diary/i })
      .first()
      .click();
    await expect(page.getByRole('button', { name: /Logged today/i }).first()).toBeVisible();

    // 3. Indoor Coach: ventilation windows and interactive CADR calculator
    await page.getByRole('button', { name: 'Indoor Coach', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Indoor Air Coach/i })).toBeVisible();
    await page.getByLabel(/Room length/i).fill('6');
    await page.getByLabel(/Room width/i).fill('5');
    // 6 * 5 * 3 * 5 ACH = 450 m3/h
    await expect(page.getByText(/450 m³\/h/i)).toBeVisible();

    // 4. Family Safety Mode
    await page.getByRole('button', { name: 'Family Safety', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Family Safety Mode/i })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /When to seek urgent medical care/i })
    ).toBeVisible();
    await expect(page.getByText(/not medical advice/i)).toBeVisible();

    // 5. Chat Assistant: grounded Q&A + uncertainty check
    await page.getByRole('button', { name: 'Ask Saans', exact: true }).click();
    await page.getByLabel(/Ask e\.g\./i).fill('Can my kids play outside at 4pm?');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    await expect(page.getByText(/World Health Organization/i).first()).toBeVisible();

    await page.getByLabel(/Ask e\.g\./i).fill('What is the air quality on Mars?');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    await expect(page.getByText(/I'm not sure/i).first()).toBeVisible();

    // 6. Community Mode & Smog Diary
    await page.getByRole('button', { name: 'Community', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Community Mode & Smog Diary/i })).toBeVisible();
    await expect(page.getByText(/Saans Neighborhood Clean-Air Update/i)).toBeVisible();

    // 7. Offline tolerance & staleness banner
    await page.getByRole('button', { name: 'Today', exact: true }).click();
    await context.setOffline(true);
    await page.getByRole('button', { name: /Refresh live AQI/i }).click();
    await expect(page.getByText(/You appear offline/i)).toBeVisible();
    await context.setOffline(false);

    // 8. One-click privacy wipe
    await page.getByRole('button', { name: /Delete my data/i }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Yes, delete everything/i })
      .click();
    await expect(page.getByRole('heading', { name: /60-second family setup/i })).toBeVisible();
  });
});
