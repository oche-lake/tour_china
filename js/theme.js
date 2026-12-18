// Apply the desktop preference before first paint. Keep the default palette on a new visit.
(() => {
    const key = 'roots.theme';
    const root = document.documentElement;
    try { if (localStorage.getItem(key) === 'dark') root.dataset.theme = 'dark'; }
    catch { /* A private session can still switch the current page. */ }

    document.addEventListener('DOMContentLoaded', () => {
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'theme-toggle';
        toggle.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
            <path class="moon" d="M21 13A9.2 9.2 0 0 1 11 3a9 9 0 1 0 10 10Z"/>
            <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>
        </svg>`;
        function update() {
            const dark = root.dataset.theme === 'dark';
            toggle.setAttribute('aria-pressed', String(dark));
            toggle.setAttribute('aria-label', RR.t('theme.dark'));
            toggle.title = dark ? RR.t('theme.toLight') : RR.t('theme.toDark');
        }
        toggle.addEventListener('click', () => {
            root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
            try { localStorage.setItem(key, root.dataset.theme); } catch { /* Session only */ }
            update();
        });
        update();
        RR.onChange(update);
        document.querySelector('.main-nav').append(toggle);
    });
})();
