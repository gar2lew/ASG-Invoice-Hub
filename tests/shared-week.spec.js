const { test, expect } = require('@playwright/test');
const { setPeriod, dayRow, setDayState, getDayState, expectTotal } = require('./helpers/invoice-period');

// Work period used by most tests: Mon 24/08/2026 to Sat 29/08/2026.
const MON = '2026-08-24';
const TUE = '2026-08-25';
const WED = '2026-08-26';
const THU = '2026-08-27';
const FRI = '2026-08-28';
const SAT = '2026-08-29';

test.describe('Work period and day selection', () => {
  test.beforeEach(async ({ page }) => {
    const errors = [];
    const consoleMessages = [];
    page.on('console', msg => {
      consoleMessages.push(`${msg.type()}: ${msg.text()}`);
      if (msg.type() === 'error') {
        errors.push(`${msg.type()}: ${msg.text()}`);
      }
    });
    page.on('pageerror', err => {
      errors.push(`PAGE ERROR: ${err.message}`);
    });
    page._jsErrors = errors;
    page._consoleMessages = consoleMessages;
    await page.goto('/invoices/new');
    await page.waitForSelector('form#invoice-form', { state: 'attached', timeout: 5000 });
    await setPeriod(page, MON, SAT);
    await expect(page.locator('#calc-days-standard .weekday')).toHaveCount(6);
  });

  test('Period dates populate the day list and summary', async ({ page }) => {
    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);

    await expect(page.locator('#period-range-trigger')).toContainText('24/08/2026 – 29/08/2026');
    await expect(page.locator('#calc-week-range')).toHaveText('24/08/2026 - 29/08/2026');

    await expect(dayRow(page, MON).locator('.weekday-date')).toHaveText('24/08/2026');
    await expect(dayRow(page, TUE).locator('.weekday-date')).toHaveText('25/08/2026');
    await expect(dayRow(page, WED).locator('.weekday-date')).toHaveText('26/08/2026');
    await expect(dayRow(page, THU).locator('.weekday-date')).toHaveText('27/08/2026');
    await expect(dayRow(page, FRI).locator('.weekday-date')).toHaveText('28/08/2026');
    await expect(dayRow(page, SAT).locator('.weekday-date')).toHaveText('29/08/2026');

    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);
  });

  test('One calendar selects a start date and then a finish date', async ({ page }) => {
    await page.locator('#period-range-trigger').click();
    await page.locator('.period-calendar-day[data-date="2026-08-17"]').click();

    await expect(page.locator('#period_from')).toHaveValue('2026-08-17');
    await expect(page.locator('#period_to')).toHaveValue('');
    await expect(page.locator('#period-calendar-status')).toHaveText('Now choose the finishing date.');

    await page.locator('.period-calendar-day[data-date="2026-08-22"]').click();
    await expect(page.locator('#period_to')).toHaveValue('2026-08-22');
    await expect(page.locator('#period-calendar')).toBeHidden();
    await expect(page.locator('#period-range-trigger')).toContainText('17/08/2026 – 22/08/2026');
    await expect(page.locator('#calc-week-range')).toHaveText('17/08/2026 - 22/08/2026');
    await expect(dayRow(page, '2026-08-17').locator('.weekday-date')).toHaveText('17/08/2026');
  });

  test('Mobile calendar navigates to a finish date in the next month', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setPeriod(page, '2026-08-31', '2026-09-05');

    await expect(page.locator('#period-range-trigger')).toContainText('31/08/2026 – 05/09/2026');
    await expect(page.locator('#period-calendar')).toHaveAttribute('data-month-count', '1');
    await expect(page.locator('#calc-days-standard .weekday')).toHaveCount(6);
  });

  test('Selecting a finish date before the start restarts date selection', async ({ page }) => {
    await page.locator('#period-range-trigger').click();
    await page.locator('.period-calendar-day[data-date="2026-08-24"]').click();
    await page.locator('.period-calendar-day[data-date="2026-08-20"]').click();

    await expect(page.locator('#period_from')).toHaveValue('2026-08-20');
    await expect(page.locator('#period_to')).toHaveValue('');
    await expect(page.locator('#period-calendar')).toBeVisible();
    await expect(page.locator('#period-calendar-status')).toHaveText('Now choose the finishing date.');
  });

  test('A date before the start restarts selection and leaves no wage line', async ({ page }) => {
    await page.locator('#period-range-trigger').click();
    await page.locator('.period-calendar-day[data-date="2026-08-24"]').click();
    await page.locator('.period-calendar-day[data-date="2026-08-20"]').click();

    await expect(page.locator('#period_from')).toHaveValue('2026-08-20');
    await expect(page.locator('#period_to')).toHaveValue('');
    await expect(page.locator('#period-error')).toBeHidden();
    await expect(page.locator('[data-line-item-type="wages"]')).toHaveCount(0);
  });

  test('Periods longer than 31 days show an error and no wage line', async ({ page }) => {
    await setPeriod(page, MON, '2026-09-30');
    await expect(page.locator('#period-error')).toHaveText('A work period can be up to 31 days.');
    await expect(page.locator('[data-line-item-type="wages"]')).toHaveCount(0);
  });

  test('Selecting one worked day updates the total and breakdown', async ({ page }) => {
    await page.locator('#clear-week').click();
    await setDayState(page, MON, 'full');

    expect(await getDayState(page, MON)).toBe('full');
    expect(await getDayState(page, TUE)).toBe('off');
    await expectTotal(page, '$180.00');

    const breakdown = await page.textContent('#calc-breakdown');
    expect(breakdown).toContain('Mon');
    expect(breakdown).not.toContain('Tue');

    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);
  });

  test('Marking a day off removes it from total and breakdown', async ({ page }) => {
    await page.locator('#clear-week').click();
    await setDayState(page, MON, 'full');
    await setDayState(page, WED, 'full');
    await setDayState(page, FRI, 'full');
    await expectTotal(page, '$540.00');

    await setDayState(page, WED, 'off');

    expect(await getDayState(page, WED)).toBe('off');
    expect(await getDayState(page, MON)).toBe('full');
    expect(await getDayState(page, FRI)).toBe('full');
    await expectTotal(page, '$360.00');

    const breakdown = await page.textContent('#calc-breakdown');
    expect(breakdown).toContain('Mon');
    expect(breakdown).toContain('Fri');
    expect(breakdown).not.toContain('Wed');

    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);
  });

  test('Selected days synchronise directly to one wage line', async ({ page }) => {
    await page.locator('#clear-week').click();
    await setDayState(page, MON, 'full');
    await setDayState(page, WED, 'full');
    await setDayState(page, FRI, 'full');

    // A wage line appears without a separate add action; only one wage row exists.
    await expect(page.locator('[data-line-item-type="wages"]')).toHaveCount(1);
    const wageRow = page.locator('[data-line-item-type="wages"]').first();
    await expect(wageRow.locator('input[name="item_description"]')).toHaveValue('Wages/Retainer - 24/08/2026 - 29/08/2026');
    await expect(wageRow.locator('input[name="item_qty"]')).toHaveValue('1');
    await expect(wageRow.locator('input[name="item_rate"]')).toHaveValue('540');

    // Other items are kept when the wage line changes.
    await page.locator('#add-line').click();
    const manualRow = page.locator('.line-row:not(.line-head):not(.wage-details):not([data-line-item-type="wages"])').last();
    await manualRow.locator('input[name="item_description"]').fill('Parking');
    await manualRow.locator('input[name="item_qty"]').fill('1');
    await manualRow.locator('input[name="item_rate"]').fill('25');
    await expect(wageRow.locator('.line-amount')).toHaveText('$540.00');

    // Moving the period re-dates the wage line. Days are keyed by date, so the new
    // Dates retain their prior state; newly added dates remain off.
    await setPeriod(page, '2026-08-31', '2026-09-05');
    await expect(wageRow.locator('input[name="item_description"]')).toHaveValue('Wages/Retainer - 31/08/2026 - 05/09/2026');
    await expect(wageRow.locator('input[name="item_rate"]')).toHaveValue('1000');
    await expect(wageRow.locator('..').locator('.wage-details')).toContainText('Mon - 31/08/2026');

    // Clear all removes the wage line and keeps the manual item.
    await page.locator('#clear-week').click();
    await expect(page.locator('[data-line-item-type="wages"]')).toHaveCount(0);
    await expect.poll(() => page.locator('input[name="item_description"]').evaluateAll(els => els.map(e => e.value))).toContain('Parking');
    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);
  });

  test('Changing the period keeps the states of days still in range', async ({ page }) => {
    await setDayState(page, WED, 'off');
    await expect(dayRow(page, WED).locator('.day-btn-active')).toHaveAttribute('data-state', 'off');

    // Shorten the period so it ends on Thursday; Wednesday stays off.
    await setPeriod(page, MON, THU);
    await expect(page.locator('#calc-days-standard .weekday')).toHaveCount(4);
    expect(await getDayState(page, WED)).toBe('off');
    expect(await getDayState(page, THU)).toBe('full');
    await expectTotal(page, '$540.00');

    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);
  });
});
