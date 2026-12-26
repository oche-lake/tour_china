const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { readFile } = require('node:fs/promises');

const culture = '/html/culture.html';
const games = '/html/games.html';
const traditions = '/html/traditions.html';

async function checkArtwork(frames) {
    // Exercise lazy images below the fold and catch initial-letter fallbacks.
    const images = frames.locator('img');
    await expect(images).toHaveCount(await frames.count());
    await images.evaluateAll(nodes => Promise.all(nodes.map(img => {
        img.loading = 'eager';
        return img.decode();
    })));
}

test('opening Culture from disk shows portraits, games and everyday traditions without a server', async ({ page }) => {
    const root = process.env.SITE_ROOT || '.';
    await page.goto(pathToFileURL(resolve(root, 'html/culture.html')).href);
    const topics = page.locator('.culture-links');
    await expect(topics.getByRole('link', { name: 'Music' })).toHaveAttribute('aria-current', 'page');
    const portrait = page.getByRole('button', { name: /Teresa Teng/ }).locator('img');
    await expect(portrait).toBeVisible();
    await portrait.scrollIntoViewIfNeeded();
    await portrait.evaluate(img => img.decode());
    await topics.getByRole('link', { name: 'Games' }).click();
    await expect(page).toHaveURL(/\/html\/games\.html$/);
    await expect(page.locator('.game-card')).toHaveCount(9);
    await expect(page.locator('.game-title').first()).toContainText('Honor of Kings');
    const icon = page.locator('.game-card img').first();
    await expect(icon).toBeVisible();
    await icon.evaluate(img => img.decode());
    await expect(page.locator('.game-card a').first()).toHaveAttribute('target', '_blank');
    await topics.getByRole('link', { name: 'Everyday Traditions' }).click();
    await expect(page).toHaveURL(/\/html\/traditions\.html$/);
    await expect(page.locator('#tea')).toBeVisible();
    await expect(page.locator('.catalog')).toHaveCount(0);
});

test('artist cards and playlists follow the supplied three-platform rankings', async ({ page }) => {
    await page.goto(culture);
    const {source, popularity} = await page.locator('#catalog-data').evaluate(el => JSON.parse(el.textContent));
    const cards = page.locator('.artist-card');
    const artists = source.singers.sort((a, b) => popularity.artists[a.id].rank - popularity.artists[b.id].rank);
    await expect(cards.locator('strong [lang="en"]')).toHaveText(artists.map(artist => artist.nameEn));
    await expect(cards.locator('.popularity-flame')).toHaveCount(0);

    await page.getByRole('link', { name: 'Playlists' }).click();
    const genres = page.locator('.music-chips button');
    await expect(genres.first()).toBeVisible();
    for (const genre of await genres.all()) {
        await genre.click();
        const category = await genre.getAttribute('value');
        const tracks = source.songs.filter(song => song.category === category)
            .sort((a, b) => popularity.tracks[a.id].rank - popularity.tracks[b.id].rank);
        const rows = page.locator('.playlist tbody tr');
        expect(await rows.locator('.track-title').evaluateAll(nodes => nodes.map(node => node.id)))
            .toEqual(tracks.map(song => 'track-' + song.id));
        await expect(rows.locator('.popularity-count')).toHaveText(tracks.map(song => popularity.tracks[song.id].score + '🔥'));
        await expect(rows.locator('.popularity-flame[aria-hidden="true"]')).toHaveCount(tracks.length);
    }
});

test('music downloads follow the gallery order and identify the counted recordings', async ({ page }) => {
    await page.goto(culture);
    await page.locator('.ranking-data summary').click();
    const {source, popularity} = await page.locator('#catalog-data').evaluate(el => JSON.parse(el.textContent));
    async function download(kind) {
        const pending = page.waitForEvent('download');
        await page.locator('#export-' + kind).click();
        const file = await pending;
        expect(file.suggestedFilename()).toBe(kind + '-' + popularity.asOf + '.csv');
        const csv = await readFile(await file.path(), 'utf8');
        expect(csv.startsWith('\uFEFF')).toBe(true);
        return csv.split('\r\n').slice(1);
    }
    const artists = await download('artists');
    expect(artists).toHaveLength(source.singers.length);
    const first = popularity.artists.s21;
    expect(artists[0]).toContain(['1', '周杰伦', 'Jay Chou', first.trackCount, first.neteaseComments,
        first.qqComments, first.kugouOwners, first.score].join('","'));
    await page.getByRole('button', { name: '中文', exact: true }).click();
    const songs = await download('songs');
    expect(songs).toHaveLength(source.songs.length);
    for (const [id, stat] of Object.entries(popularity.tracks)) {
        const row = songs[stat.rank - 1];
        expect(row.startsWith('"' + id + '","' + stat.rank + '",')).toBe(true);
        expect(row).toContain([stat.neteaseComments, stat.qqComments, stat.kugouOwners, stat.score,
            stat.coverage].map(value => '"' + (value ?? '') + '"').join(','));
        expect(row).toContain([stat.neteaseUrl, stat.qqUrl, stat.kugouUrl].join('","'));
        if (stat.note) expect(row).toContain(stat.note);
    }
});

test('Go Live previews show the current gallery without registering an offline worker', async ({ page }) => {
    await page.route(culture, async route => {
        const response = await route.fetch();
        const body = (await response.text()).replace('</body>',
            '<!-- Code injected by live-server --><script></script></body>');
        await route.fulfill({ response, body });
    });
    await page.goto(culture);
    await expect(page.locator('.artist-card img').first()).toBeVisible();
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});

test('Qishui opens in a separate tab and leaves the playlist in place', async ({ page, context }) => {
    // Verify navigation without relying on a third-party site during CI.
    await context.route('https://music.douyin.com/**', route =>
        route.fulfill({ contentType: 'text/html', body: '<title>Qishui</title>' }));
    await page.goto(culture + '#songs');
    const song = page.getByRole('row', { name: /The Moon Represents My Heart/ }).getByRole('link');
    const opened = page.waitForEvent('popup');
    await song.click();
    const tab = await opened;
    await expect(tab).toHaveURL('https://music.douyin.com/qishui/share/track?track_id=6732427325268297729');
    expect(await tab.evaluate(() => window.opener === null)).toBe(true);
    await expect(page).toHaveURL(culture + '#songs');
    await expect(song).toBeVisible();
    await page.goto('/html/apps.html#music');
    await expect(page.locator('#qishui a[href="https://music.douyin.com/qishui"]')).toHaveAttribute('target', '_blank');
    await expect(page.locator('#netease a[href="https://music.163.com/"]')).toHaveAttribute('target', '_blank');
    await expect(page.locator('#qishui a[href="culture.html#songs"]:not([target])')).toHaveCount(2);
});

test('the saved guide includes both galleries and their artwork', async ({ page, context }) => {
    await page.goto('/');
    const save = page.locator('footer .offline-save');
    await save.click();
    await expect(save).toHaveText(/Saved offline/, { timeout: 20000 });
    await context.setOffline(true);

    for (const [url, card] of [[culture, '.artist-card'], [games, '.game-card']]) {
        const tab = await context.newPage();
        const response = await tab.goto(url);
        expect(response.fromServiceWorker()).toBe(true);
        const cards = tab.locator(card);
        await expect(cards.first()).toBeVisible();
        await checkArtwork(cards);
        if (url === culture) {
            await tab.getByRole('link', { name: 'Playlists' }).click();
            const genres = tab.locator('.music-chips button');
            await expect(genres.first()).toBeVisible();
            for (const genre of await genres.all()) {
                await genre.click();
                await checkArtwork(tab.locator('.credit-photos .artwork'));
            }
        }
    }
    await page.goto(traditions);
    await expect(page.locator('#new-year')).toBeVisible();
});

test('culture topics, artist dropdowns and genre playlists have distinct views', async ({ page }) => {
    await page.goto(culture + '#craft', { waitUntil: 'commit' });
    await expect(page).toHaveURL(traditions + '#craft');
    await expect(page.locator('#craft')).toBeVisible();
    await expect(page.locator('#music')).toBeHidden();
    await page.locator('.culture-links').getByRole('link', { name: 'Music' }).click();
    await expect(page.locator('#traditions')).toBeHidden();
    await expect(page.locator('#games')).toBeHidden();
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    const artist = page.getByRole('button', { name: /Teresa Teng/ });
    await artist.press('Enter');
    await expect(artist).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#artist-songs')).toContainText('The Moon Represents My Heart');
    await expect(page.locator('.artist-heading a')).toHaveAttribute('href',
        'https://music.douyin.com/qishui/share/artist?artist_id=6815165111875930113');
    await page.keyboard.press('Escape');
    await expect(page.locator('#artist-songs')).toBeHidden();
    await expect(artist).toBeFocused();

    await page.getByRole('link', { name: 'Playlists' }).click();
    await page.locator('.music-chips').getByRole('button', { name: /Guofeng/ }).click();
    const track = page.getByRole('row', { name: /Blue and White Porcelain/ });
    await expect(track).toContainText('Jay Chou');
    await expect(track.locator('.track-artist img')).toHaveAttribute('src', /artists\/s21\./);
    await expect(track.getByRole('link')).toHaveAttribute('href', /^https:\/\/music\.douyin\.com\/qishui\/share\/(track|playlist)\?/);
    await page.goBack();
    await expect(artist).toBeVisible();
    await page.goForward();
    await expect(track).toBeVisible();
    await page.goto(culture + '#games', { waitUntil: 'commit' });
    await expect(page).toHaveURL(games + '#games');
    await expect(page.locator('.game-card').first()).toBeVisible();
});

test('mobile playlists and game filters work in Chinese', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(culture + '#songs');
    await page.locator('#playlist-genre').selectOption('pop');
    await page.getByRole('button', { name: '中文', exact: true }).click();
    await expect(page.locator('#playlist-genre')).toHaveValue('pop');
    await expect(page.locator('.playlist tbody tr').first()).toContainText('晴天');
    await expect(page.locator('.popularity-note')).toContainText('酷狗音乐');
    await page.locator('.culture-links').getByRole('link', { name: '游戏' }).click();
    await expect(page).toHaveURL(games);
    await page.locator('#game-platform').selectOption('PC');
    await expect(page.locator('.game-card').first().locator('img')).toBeVisible();
    await expect(page.locator('.game-card').filter({ hasNotText: 'PC' })).toHaveCount(0);
    await page.locator('a[href="#game-history"]').click();
    await expect(page.locator('#game-timeline')).toBeVisible();
    await expect(page.locator('#game-list')).toBeHidden();
    await page.goBack();
    await expect(page.locator('#game-platform')).toHaveValue('PC');
    await page.locator('#game-year').selectOption('asc');
    await page.locator('#game-reset').click();
    await expect(page.locator('#game-year')).toHaveValue('popular');
    await expect(page.locator('.game-card')).toHaveCount(9);
    await expect(page.locator('.game-title').first()).toContainText('王者荣耀');
});
