const { test, expect } = require('@playwright/test');

test.use({ storageState: 'e2e-storage-state.json' });

test.describe('Rep Login Test', () => {
  test('rep can log in and access invoice page', async ({ page }) => {
    // Go to the invoice page
    await page.goto('/invoices/new');
    // Wait for the invoice form to be visible
    await expect(page.locator('#invoice-form')).toBeVisible();
    // The work period picker is visible
    await expect(page.locator('#period_from')).toBeVisible();
    await expect(page.locator('#period_to')).toBeVisible();
  });
});