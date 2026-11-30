const { test, expect } = require('@playwright/test');
const { setPeriod, setDayState, expectTotal } = require('./helpers/invoice-period');

test.describe('Wage Detail Persistence', () => {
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

  test('wage details persist when saving and reopening invoice', async ({ page }) => {
    await page.locator('#clear-week').click();

    // Mon, Wed (full), Sat (half)
    await setDayState(page, '2026-08-24', 'full');
    await setDayState(page, '2026-08-26', 'full');
    await setDayState(page, '2026-08-29', 'half');

    await page.fill('#customer_name', 'Persistence Test Customer');
    await page.fill('#customer_address', '123 Persistence Street');
    await page.fill('#notes', 'Test notes for persistence');

    const wageRow = page.locator('[data-line-item-type="wages"]').first();
    await expect(wageRow).toBeVisible({ timeout: 5000 });

    const primaryDesc = await wageRow.locator('input[name="item_description"]').inputValue();
    expect(primaryDesc).toBe('Wages/Retainer - 24/08/2026 - 29/08/2026');
    expect(primaryDesc).not.toContain('$');

    const detailsRow = page.locator('.wage-details').first();
    await expect(detailsRow).toBeVisible({ timeout: 5000 });

    const detailsText = await detailsRow.textContent();
    expect(detailsText).toContain('Mon - 24/08/2026 - Full day - $180.00');
    expect(detailsText).toContain('Wed - 26/08/2026 - Full day - $180.00');
    expect(detailsText).toContain('Sat - 29/08/2026 - Half day - $100.00');

    expect(detailsText).not.toContain('Tue');
    expect(detailsText).not.toContain('Thu');
    expect(detailsText).not.toContain('Fri');

    // Save the invoice
    await page.click('#submit-draft');
    await page.waitForURL(/\/invoices\/\d+/);

    const invoiceId = page.url().match(/\/invoices\/(\d+)/)[1];

    const wageRowView = page.locator('table.table tbody tr').filter({ hasText: 'Wages/Retainer' });
    await expect(wageRowView.first()).toBeVisible({ timeout: 5000 });

    // Navigate back to edit
    await page.goto(`/invoices/${invoiceId}/edit`);
    await page.waitForSelector('form#invoice-form', { state: 'attached', timeout: 5000 });
    await page.waitForFunction(
      () => document.querySelectorAll('[data-line-item-type="wages"]').length > 0,
      { timeout: 10000 }
    );

    const restoredWageRow = page.locator('[data-line-item-type="wages"]').first();
    await expect(restoredWageRow).toBeVisible({ timeout: 5000 });

    // The period is rebuilt from the saved worked days: Mon 24/08 to Sat 29/08.
    await expect(page.locator('#period_from_display')).toHaveValue('24/08/2026');
    await expect(page.locator('#period_to_display')).toHaveValue('29/08/2026');
    await expect(page.locator('#calc-days-standard .weekday[data-date="2026-08-25"] .day-btn-active')).toHaveAttribute('data-state', 'off');

    const restoredPrimaryDesc = await restoredWageRow.locator('input[name="item_description"]').inputValue();
    expect(restoredPrimaryDesc).toBe('Wages/Retainer - 24/08/2026 - 29/08/2026');
    expect(restoredPrimaryDesc).not.toContain('$');

    const restoredDetailsText = await page.locator('.wage-details').first().textContent();
    expect(restoredDetailsText).toContain('Mon - 24/08/2026 - Full day - $180.00');
    expect(restoredDetailsText).toContain('Wed - 26/08/2026 - Full day - $180.00');
    expect(restoredDetailsText).toContain('Sat - 29/08/2026 - Half day - $100.00');

    expect(restoredDetailsText).not.toContain('Tue');
    expect(restoredDetailsText).not.toContain('Thu');
    expect(restoredDetailsText).not.toContain('Fri');
    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);
  });

  test('clearing all days leaves no wage line and a zero total', async ({ page }) => {
    await page.locator('#clear-week').click();

    await page.fill('#customer_name', 'Ordinary Line Test');
    await page.fill('#customer_address', '456 Ordinary Ave');
    await page.fill('#notes', 'Test ordinary line');

    await expect(page.locator('[data-line-item-type="wages"]')).toHaveCount(0);
    await expectTotal(page, '$0.00');
    expect(page._jsErrors.filter(message => message.startsWith('PAGE ERROR:'))).toEqual([]);
  });

  test('Saturday half-day state persists after save and reload', async ({ page }) => {
    await page.locator('#clear-week').click();
    // Mon and Tue full, Sat half.
    await setDayState(page, '2026-08-24', 'full');
    await setDayState(page, '2026-08-25', 'full');

    await page.fill('#customer_name', 'Half Day Persistence Test');
    await setDayState(page, '2026-08-29', 'half');
    await expectTotal(page, '$460.00');

    // Save
    await page.click('#submit-draft');
    await page.waitForURL(/\/invoices\/\d+/);
    const invoiceId = page.url().match(/\/invoices\/(\d+)/)[1];

    // Reload for editing
    await page.goto(`/invoices/${invoiceId}/edit`);
    await page.waitForSelector('form#invoice-form', { state: 'attached', timeout: 5000 });
    await page.waitForFunction(
      () => document.querySelectorAll('[data-line-item-type="wages"]').length > 0,
      { timeout: 10000 }
    );

    // Verify the total is preserved
    const wageRow = page.locator('[data-line-item-type="wages"]').first();
    await expect(wageRow.locator('input[name="item_rate"]')).toHaveValue('460');

    // Verify details show half/full labels
    const detailsText = await page.locator('.wage-details').first().textContent();
    expect(detailsText).toContain('Half day');
    expect(detailsText).toContain('Full day');
  });
});
