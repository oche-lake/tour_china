const { defineConfig } = require('@playwright/test');

const baseURL = 'http://127.0.0.1:4173';

module.exports = defineConfig({
    testDir: './tests',
    forbidOnly: !!process.env.CI,
    use: { baseURL, browserName: 'chromium' },
    webServer: {
        command: 'python3 -m http.server 4173 --bind 127.0.0.1',
        cwd: process.env.SITE_ROOT || '.',
        url: baseURL,
        stderr: 'ignore', // The offline download logs a request for every asset.
    },
});
