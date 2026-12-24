const { test, expect } = require('@playwright/test');

const beijing = '/html/travel.html?city=beijing';

test('saving and removing a trip place survive reloads', async ({ page }) => {
    await page.goto(beijing);
    const save = page.locator('#stops button[data-place="heaven"]');
    const rows = page.locator('#itinerary li');
    await save.click();
    await expect(rows).toHaveText([/Temple of Heaven/]);

    await page.reload();
    await expect(rows).toHaveText([/Temple of Heaven/]);
    await expect(save).toBeDisabled();
    await page.getByRole('button', { name: 'Remove · Temple of Heaven' }).click();
    await expect(rows).toHaveCount(0);

    await page.reload();
    await expect(page.locator('#trip-empty')).toBeVisible();
    await expect(rows).toHaveCount(0);
    await expect(save).toBeEnabled();
});

test('two open tabs keep both saves and sync a removal', async ({ page, context }) => {
    const other = await context.newPage();
    await Promise.all([page.goto(beijing), other.goto(beijing)]);
    await Promise.all([
        page.locator('#stops button[data-place="heaven"]').click(),
        other.locator('#stops button[data-place="jingshan"]').click(),
    ]);

    // Either save can finish first. Both tabs must update without a reload.
    for (const tab of [page, other]) {
        const rows = tab.locator('#itinerary li');
        await expect(rows).toHaveCount(2);
        await expect(rows.getByRole('link', { name: /Temple of Heaven/ })).toBeVisible();
        await expect(rows.getByRole('link', { name: /Jingshan Park/ })).toBeVisible();
    }
    await other.getByRole('button', { name: 'Remove · Temple of Heaven' }).click();
    for (const tab of [page, other]) {
        await expect(tab.locator('#itinerary li')).toHaveText([/Jingshan Park/]);
    }
    await page.reload();
    await expect(page.locator('#itinerary li')).toHaveText([/Jingshan Park/]);
});

test('language and theme choices persist and can be switched back', async ({ page }) => {
    await page.goto('/');
    const english = page.locator('h1 [lang="en"]');
    const chinese = page.locator('h1 [lang="zh"]');
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(chinese).toBeVisible();
    await expect(english).toBeHidden();
    await page.getByRole('button', { name: '深色模式' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.reload();
    await expect(page.getByRole('link', { name: '旅行', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '深色模式' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: /^EN\+\s*中$/ }).click();
    await expect(english).toBeVisible();
    await expect(chinese).toBeVisible();
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(chinese).toBeHidden();
    await page.getByRole('button', { name: 'Dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('the saved guide opens an unvisited phrasebook and its audio offline', async ({ page, context }) => {
    test.setTimeout(60000);
    await page.goto('/');
    const save = page.getByRole('button', { name: 'Save offline' });
    await save.click();
    await expect(page.getByRole('button', { name: /Saved offline/ })).toBeVisible({ timeout: 30000 });

    await context.setOffline(true);
    const response = await page.goto('/html/apps.html#phrases');
    expect(response.fromServiceWorker()).toBe(true);
    await page.locator('#phrases summary').filter({ hasText: 'Getting around' }).click();
    const phrase = page.locator('#phrases .phrase').filter({ hasText: '请带我去这个地址。' });
    await expect(phrase).toBeVisible();

    // Only the full offline download includes audio. Request the start of the WAV.
    const header = await phrase.locator('audio').evaluate(async audio => {
        const clip = await fetch(audio.src, { headers: { Range: 'bytes=0-3' } });
        return [clip.status, await clip.text()];
    });
    expect(header).toEqual([206, 'RIFF']);
});
