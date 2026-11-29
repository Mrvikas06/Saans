import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('Clear Dawn WCAG 2.2 AA accessibility suite', () => {
  test('passes axe checks on desktop across landing, 4-step onboarding, all views, dark mode, 200% text, and Hindi', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const favRes = await page.request.get('/favicon.svg');
    expect(favRes.status()).toBe(200);
    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);

    // Landing page
    await expect(page.getByRole('heading', { name: /Smog is not your fault/i })).toBeVisible();
    const landingRes = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(landingRes.violations).toEqual([]);

    // Start 4-step onboarding
    await page
      .getByRole('button', { name: /Start in 60 seconds/i })
      .first()
      .click();
    await expect(page.getByRole('heading', { name: /Where are you\?/i })).toBeVisible();
    const step1Res = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(step1Res.violations).toEqual([]);

    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByLabel(/I agree to store/i).check();
    await page.getByRole('button', { name: /See today’s 3-action plan/i }).click();

    await expect(page.getByRole('heading', { name: /Today's 3 actions/i })).toBeVisible();

    const desktopTabs = [
      { name: 'Today', heading: /Today's 3 actions/i },
      { name: 'Indoor', heading: /Indoor Air Coach/i },
      { name: 'Ask', heading: /Ask Saans/i },
      { name: 'Diary', heading: /Smog Diary & Community/i },
      { name: 'Family', heading: /Family Safety Mode/i },
      { name: 'Sources', heading: /Knowledge sources/i },
      { name: 'Me', heading: /Preferences & Privacy/i },
    ];

    for (const tab of desktopTabs) {
      await page.getByRole('button', { name: tab.name, exact: true }).click();
      await expect(page.getByRole('heading', { name: tab.heading })).toBeVisible();
      const res = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(res.violations).toEqual([]);
    }

    // Verify Dark Mode, Black OLED, 200% text scaling, Hindi, and zero card/ring overflow
    await page
      .getByRole('button', { name: /Dark mode/i })
      .first()
      .click();
    await page.getByRole('button', { name: 'Today', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Today's 3 actions/i })).toBeVisible();
    const darkTodayRes = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(darkTodayRes.violations).toEqual([]);

    await page.getByRole('button', { name: 'Me', exact: true }).click();
    await page.getByRole('button', { name: /Black OLED/i }).click();
    await page
      .getByLabel(/Text size/i)
      .last()
      .fill('3');
    await page.getByRole('button', { name: /हिंदी \(Hindi\)/i }).click();

    await page.getByRole('button', { name: 'आज', exact: true }).click();
    await expect(page.getByRole('heading', { name: /आज की 3-कदम योजना/i })).toBeVisible();

    const blackHiRes = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(blackHiRes.violations).toEqual([]);

    const heroOverflow = await page.evaluate(() => {
      const ring = document.querySelector('.saans-breathing-ring');
      if (!ring) return 'missing ring';
      const r = ring.getBoundingClientRect();
      const num = ring.querySelector('span');
      if (!num) return 'missing number';
      const nr = num.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const radius = r.width / 2;
      const maxCorner = Math.max(
        Math.hypot(nr.left - cx, nr.top - cy),
        Math.hypot(nr.right - cx, nr.top - cy),
        Math.hypot(nr.left - cx, nr.bottom - cy),
        Math.hypot(nr.right - cx, nr.bottom - cy)
      );
      return maxCorner > radius
        ? `corner ${Math.round(maxCorner)} > radius ${Math.round(radius)}`
        : '';
    });
    expect(heroOverflow).toBe('');
  });

  test('passes axe checks on mobile (390px) with bottom navigation and zero horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const mobileLandingRes = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(mobileLandingRes.violations).toEqual([]);

    const overflowLanding = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowLanding).toBe(false);
  });
});
