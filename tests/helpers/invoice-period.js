// Helpers for the work-period invoice form (views/new-invoice.ejs + public/js/invoice-form.js).
// The form takes a first and last day, then lets users include or remove each day.
// A full Mon-Sat week is preselected at $1,000.

const { expect } = require('@playwright/test');

async function setPeriod(page, fromIso, toIso) {
  const calendar = page.locator('#period-calendar');
  const firstMonth = new Date(`${fromIso}T00:00:00`);
  const lastMonth = new Date(`${toIso}T00:00:00`);
  await page.locator('#period-range-trigger').click();
  while (true) {
    const visibleMonth = await calendar.getAttribute('data-visible-month');
    const [year, month] = visibleMonth.split('-').map(Number);
    const visibleStart = new Date(year, month - 1, 1);
    const visibleEnd = new Date(year, month - 1 + Number(await calendar.getAttribute('data-month-count')), 1);
    if (firstMonth >= visibleStart && firstMonth < visibleEnd) break;
    await page.locator(firstMonth < visibleStart ? '#period-calendar-prev' : '#period-calendar-next').click();
  }
  await page.locator(`.period-calendar-day[data-date="${fromIso}"]`).click();
  while (true) {
    const visibleMonth = await calendar.getAttribute('data-visible-month');
    const count = Number(await calendar.getAttribute('data-month-count'));
    const [year, month] = visibleMonth.split('-').map(Number);
    const visibleStart = new Date(year, month - 1, 1);
    const visibleEnd = new Date(year, month - 1 + count, 1);
    if (lastMonth >= visibleStart && lastMonth < visibleEnd) break;
    await page.locator(lastMonth < visibleStart ? '#period-calendar-prev' : '#period-calendar-next').click();
  }
  await page.locator(`.period-calendar-day[data-date="${toIso}"]`).click();
}

function dayRow(page, iso) {
  return page.locator(`#calc-days-standard .weekday[data-date="${iso}"]`);
}

async function setDayState(page, iso, state) {
  const row = dayRow(page, iso);
  const current = await getDayState(page, iso);
  if (state === 'off') {
    if (current !== 'off') await row.locator('.day-btn[data-state="off"]').click();
    return;
  }
  if (state === 'half' && !iso.endsWith('-29')) throw new Error('Only Saturday can be selected as a half day.');
  if (current === 'off') await row.locator('.day-btn:not([data-state="off"])').click();
}

async function getDayState(page, iso) {
  return dayRow(page, iso).locator('.day-btn-active').getAttribute('data-state');
}

async function expectTotal(page, text) {
  await expect(page.locator('#calc-total')).toHaveText(text);
}

async function wageDetailsText(page) {
  return (await page.locator('.wage-details').first().textContent()) || '';
}

module.exports = { setPeriod, dayRow, setDayState, getDayState, expectTotal, wageDetailsText };
