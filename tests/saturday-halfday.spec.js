const { test, expect } = require('@playwright/test');
const { setPeriod, setDayState, getDayState, expectTotal, wageDetailsText } = require('./helpers/invoice-period');

const MON = '2026-08-24';
const FRI = '2026-08-28';
const SAT = '2026-08-29';

test.describe('Full-week wage allocation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/invoices/new');
    await expect(page.locator('#invoice-form')).toBeVisible();
    await setPeriod(page, MON, SAT);
    await expect(page.locator('#calc-days-standard .weekday')).toHaveCount(6);
  });

  test('full week defaults to $1,000 with Saturday as a half day', async ({ page }) => {
    for (const iso of ['2026-08-24', '2026-08-25', '2026-08-26', '2026-08-27', FRI]) {
      expect(await getDayState(page, iso)).toBe('full');
    }
    expect(await getDayState(page, SAT)).toBe('half');
    await expectTotal(page, '$1,000.00');
  });

  test('removing a weekday subtracts $180 and can be restored', async ({ page }) => {
    await setDayState(page, FRI, 'off');
    await expectTotal(page, '$820.00');
    await setDayState(page, FRI, 'full');
    await expectTotal(page, '$1,000.00');
  });

  test('removing Saturday subtracts its $100 half day and can be restored', async ({ page }) => {
    await setDayState(page, SAT, 'off');
    await expectTotal(page, '$900.00');
    expect(await getDayState(page, SAT)).toBe('off');
    await setDayState(page, SAT, 'half');
    await expectTotal(page, '$1,000.00');
  });

  test('full-week action restores all standard days after clearing', async ({ page }) => {
    await page.locator('#clear-week').click();
    await expectTotal(page, '$0.00');
    await page.locator('#select-full-week').click();
    await expectTotal(page, '$1,000.00');
    expect(await getDayState(page, SAT)).toBe('half');
  });

  test('invoice details show weekday and Saturday rates', async ({ page }) => {
    const details = await wageDetailsText(page);
    expect(details).toContain('Mon - 24/08/2026 - Full day - $180.00');
    expect(details).toContain('Sat - 29/08/2026 - Half day - $100.00');
  });
});
