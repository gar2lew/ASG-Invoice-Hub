const { test, expect } = require('@playwright/test');
const { setPeriod, setDayState, expectTotal } = require('./helpers/invoice-period');

test.describe('Structured Wage Descriptions', () => {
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
    await page.waitForSelector('form#invoice-form', {
      state: 'attached',
      timeout: 5000
    });
    await setPeriod(page, '2026-08-24', '2026-08-29');
    await expect(page.locator('#calc-days-standard .weekday')).toHaveCount(6);
  });

  test('wage line has structured description and day details', async ({ page }) => {
    // Mon-Thu worked (default), Fri off, Sat half.
    await setDayState(page, '2026-08-28', 'off');
    await setDayState(page, '2026-08-29', 'half');

    await page.fill('#customer_name', 'Test Customer');
    await page.fill('#customer_address', '123 Test Street');
    await page.fill('#notes', 'Test notes');

    const wageRow = page.locator('[data-line-item-type="wages"]').first();
    await expect(wageRow).toBeVisible();

    const primaryDesc = await wageRow.locator('input[name="item_description"]').inputValue();
    expect(primaryDesc).toBe('Wages/Retainer - 24/08/2026 - 29/08/2026');
    expect(primaryDesc).not.toContain('$900.00');

    const wageLineRate = await wageRow.locator('input[name="item_rate"]').inputValue();
    expect(wageLineRate).toBe('820');

    const detailsRow = wageRow.locator('..').locator('.wage-details').first();
    await expect(detailsRow).toBeVisible();

    const detailsText = await detailsRow.textContent();
    expect(detailsText).toContain('Mon - 24/08/2026');
    expect(detailsText).toContain('Tue - 25/08/2026');
    expect(detailsText).toContain('Wed - 26/08/2026');
    expect(detailsText).toContain('Thu - 27/08/2026');
    expect(detailsText).toContain('Sat - 29/08/2026');
    expect(detailsText).not.toContain('Fri');

    const previewHtml = await page.locator('#pv-items').innerHTML();
    expect(previewHtml).toContain('Wages/Retainer - 24/08/2026 - 29/08/2026');
    expect(previewHtml).toContain('Mon - 24/08/2026');
    expect(previewHtml).toContain('Sat - 29/08/2026');

    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);
  });

  test('ordinary line items remain compatible alongside the wage line', async ({ page }) => {
    // Only Monday worked.
    await page.locator('#clear-week').click();
    await setDayState(page, '2026-08-24', 'full');

    const wageRow = page.locator('[data-line-item-type="wages"]').first();
    await expect(wageRow).toBeVisible();
    await expect(wageRow.locator('input[name="item_rate"]')).toHaveValue('180');

    // A manual item added after the wage line is kept and totalled separately.
    await page.locator('#add-line').click();
    const manualRow = page.locator('.line-row:not(.line-head):not(.wage-details):not([data-line-item-type="wages"])').last();
    await manualRow.locator('input[name="item_description"]').fill('Mileage');
    await manualRow.locator('input[name="item_qty"]').fill('2');
    await manualRow.locator('input[name="item_rate"]').fill('10');

    await expect(page.locator('#t-subtotal')).toHaveText('$200.00');
    await expect(page.locator('#t-total')).toHaveText('$200.00');
    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);
  });

  test('half-day details render correctly', async ({ page }) => {
    const detailsText = await page.locator('.wage-details').first().textContent();

    expect(detailsText).toContain('Mon - 24/08/2026 - Full day - $180.00');
    expect(detailsText).toContain('Sat - 29/08/2026 - Half day - $100.00');
    await expectTotal(page, '$1,000.00');
    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);
  });
});
