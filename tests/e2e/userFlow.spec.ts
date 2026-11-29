import { expect, test } from '@playwright/test';

test.describe('Saans Clear Dawn end-to-end user flow', () => {
  test('landing -> 4-step onboarding -> Today sheet -> Indoor CADR -> Family -> Ask -> Diary -> Offline -> Me delete', async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // 1. Landing interactive swap showcase
    await expect(page.getByRole('heading', { name: /Smog is not your fault/i })).toBeVisible();
    await page.getByRole('button', { name: /Swap wood stove for LPG/i }).click();
    await expect(page.getByText(/4850 g/i)).toBeVisible();

    // 2. 4-step onboarding
    await page
      .getByRole('button', { name: /Start in 60 seconds/i })
      .first()
      .click();
    await page.getByRole('button', { name: /Delhi — Rohini/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();

    await page.getByLabel(/Someone here has asthma/i).check();
    await page.getByRole('button', { name: /Continue/i }).click();

    await page.getByRole('button', { name: /Two-wheeler/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();

    await page.getByRole('button', { name: /See today’s 3-action plan/i }).click();
    await expect(page.getByRole('alert')).toContainText(/privacy consent/i);

    await page.getByLabel(/I agree to store/i).check();
    await page.getByRole('button', { name: /See today’s 3-action plan/i }).click();

    // 3. Today screen: breathing hero, Why sheet, Done logging
    await expect(page.getByRole('heading', { name: /Today's 3 actions/i })).toBeVisible();
    await expect(page.getByText(/Delhi · Rohini/i).first()).toBeVisible();

    await page
      .getByRole('button', { name: /Why this advice\?/i })
      .first()
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText(/Calculation inputs & assumptions/i)).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: /Close/i }).click();

    await page.getByRole('button', { name: 'Done', exact: true }).first().click();
    await expect(page.getByRole('button', { name: /Done today/i }).first()).toBeVisible();

    // 4. Indoor Coach CADR calculator
    await page.getByRole('button', { name: 'Indoor', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Indoor Air Coach/i })).toBeVisible();
    await page.getByLabel(/Room length/i).fill('6');
    await page.getByLabel(/Room width/i).fill('5');
    await expect(page.getByText(/450 m³\/h/i)).toBeVisible();

    // 5. Family Safety Mode
    await page.getByRole('button', { name: 'Family', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Family Safety Mode/i })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /When to see a doctor urgently/i })
    ).toBeVisible();

    // 6. Ask Saans chat + source sheet + uncertainty
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    await page.getByLabel(/Can my kids play outside/i).fill('Can my kids play outside at 4pm?');
    await page.locator('#main-content').getByRole('button', { name: 'Ask', exact: true }).click();
    await expect(
      page.getByRole('button', { name: /World Health Organization/i }).first()
    ).toBeVisible();
    await page
      .getByRole('button', { name: /World Health Organization/i })
      .first()
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: /Close/i }).click();

    await page.getByLabel(/Can my kids play outside/i).fill('What is the air quality on Mars?');
    await page.locator('#main-content').getByRole('button', { name: 'Ask', exact: true }).click();
    await expect(page.getByText(/I'm not sure/i).first()).toBeVisible();

    // 7. Diary & Community
    await page.getByRole('button', { name: 'Diary', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Smog Diary & Community/i })).toBeVisible();
    await expect(page.getByText(/Saans Neighborhood Clean-Air Update/i)).toBeVisible();

    // 8. Offline tolerance
    await page.getByRole('button', { name: 'Today', exact: true }).click();
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Refresh', exact: true }).click();
    await expect(page.getByText(/You appear offline/i)).toBeVisible();
    await context.setOffline(false);

    // 9. Me -> One-tap delete all data -> returns to Landing
    await page.getByRole('button', { name: 'Me', exact: true }).click();
    await page.getByRole('button', { name: /Delete all my data/i }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Yes, delete everything/i })
      .click();
    await expect(page.getByRole('heading', { name: /Smog is not your fault/i })).toBeVisible();
  });
});
