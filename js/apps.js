(() => {
    const list = document.getElementById('checklist');
    const boxes = [...list.querySelectorAll('input')];
    const meter = list.querySelector('progress');
    const key = 'roots.checklist.v1';
    const status = document.getElementById('check-storage');

    function translated(key, values) {
        return RR.pair(RR.t(key, values, 'en'), RR.t(key, values, 'zh'));
    }

    function update() {
        const values = boxes.filter(box => box.checked).map(box => box.value);
        meter.max = boxes.length;
        meter.value = values.length;
        document.getElementById('progress').replaceChildren(
            translated('apps.complete', {count: values.length, total: boxes.length})
        );
        return values;
    }

    function temporary() {
        status.replaceChildren(translated('apps.temporary'));
    }
    try {
        const saved = JSON.parse(localStorage.getItem(key) || '[]');
        if (Array.isArray(saved)) boxes.forEach(box => box.checked = saved.includes(box.value));
        status.replaceChildren(translated('apps.storage'));
    } catch { temporary(); }
    update();
    list.addEventListener('change', () => {
        const values = update();
        try { localStorage.setItem(key, JSON.stringify(values)); }
        catch { temporary(); }
    });

    const clips = document.querySelectorAll('#phrases audio');
    // WebKit can focus the player without providing a playback shortcut.
    // Leave the browser's inner controls (seek, mute, menu) to the browser.
    function playbackKey(event) {
        const clip = event.currentTarget;
        if ((event.key !== ' ' && event.key !== 'Enter') || !clip.matches(':focus-visible') ||
            event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        // Intercept both phases so native Space keyup cannot toggle playback twice.
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat || event.type === 'keyup') return;
        if (clip.paused) clip.play().catch(error => console.warn('Unable to play phrase', error));
        else clip.pause();
    }
    for (const clip of clips) {
        const en = clip.getAttribute('aria-label');
        const zh = '听普通话 · ' + clip.previousElementSibling.querySelector('[lang="zh"]').textContent;
        function labelClip() {
            clip.setAttribute('aria-label', RR.pick(en, zh));
            clip.lang = RR.lang === 'zh' ? 'zh' : 'en';
        }
        labelClip();
        RR.onChange(labelClip);
        clip.addEventListener('keydown', playbackKey, true);
        clip.addEventListener('keyup', playbackKey, true);
        clip.addEventListener('play', () => {
            clips.forEach(other => { if (other !== clip) other.pause(); });
        });
    }
})();

(() => {
    // Mobile WebKit needs explicit keyboard scrolling for the city table.
    const table = document.querySelector('#buses .bus-table');
    table.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        if (table.scrollWidth <= table.clientWidth) return;
        event.preventDefault();
        table.scrollLeft += (event.key === 'ArrowRight' ? 1 : -1) * table.clientWidth / 2;
    });

    // Copy only the Chinese question in all three language modes.
    const button = document.getElementById('copy-bus');
    const phrase = document.getElementById('bus-question');
    const label = button.querySelector('[aria-live]');
    let reset;
    function show(key) {
        label.replaceChildren(RR.pair(RR.t(key, {}, 'en'), RR.t(key, {}, 'zh')));
    }
    button.hidden = false;
    button.addEventListener('click', async () => {
        clearTimeout(reset);
        try {
            await navigator.clipboard.writeText(phrase.textContent);
            show('travel.copied');
        } catch {
            const range = document.createRange();
            range.selectNodeContents(phrase);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            show('travel.manual');
        }
        reset = setTimeout(() => show('travel.copy'), 3500);
    });
})();

// Keep the directory compact, with a preview of the apps inside each category.
(() => {
    const directory = document.getElementById('downloads');
    for (const category of directory.querySelectorAll(':scope > .app-category')) {
        const preview = document.createElement('span');
        preview.className = 'app-preview';
        preview.setAttribute('aria-hidden', 'true');
        for (const icon of category.querySelectorAll('.app-group summary img')) {
            preview.append(icon.cloneNode());
        }
        category.querySelector('h3').append(preview);
    }

    const key = 'roots.apps.collapsed';
    try { directory.open = localStorage.getItem(key) !== 'true'; } catch { /* Use the HTML default. */ }
    directory.addEventListener('toggle', () => {
        try { localStorage.setItem(key, String(!directory.open)); } catch { /* Page only. */ }
    });

    // Open nested destinations before the browser scrolls, even for a repeat click
    // on the current hash. Travel and Gallery also link directly to categories.
    function reveal(hash) {
        const target = document.getElementById(hash.slice(1));
        const first = target?.id === 'buses' ? target.querySelector('details') : target?.closest('details');
        for (let panel = first; panel; panel = panel.parentElement.closest('details')) {
            panel.open = true;
        }
    }
    document.querySelectorAll('main a[href^="#"]').forEach(link => {
        link.addEventListener('click', event => {
            if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) reveal(link.hash);
        });
    });
    window.addEventListener('hashchange', () => reveal(location.hash));
    reveal(location.hash);
})();

// Track the section beneath the sticky header, including changes to open app rows.
(() => {
    const nav = document.querySelector('.section-nav');
    const entries = Array.from(nav.querySelectorAll('a'), link => ({
        link, target: document.getElementById(link.hash.slice(1))
    }));
    const header = document.querySelector('.site-header');
    let current, headingTop, pending = false;
    function highlight() {
        pending = false;
        if (!nav.offsetWidth) return;
        const line = header.offsetHeight + 48;
        let next = entries[0];
        for (const entry of entries) {
            if (!entry.target.getClientRects().length) continue;
            if (entry.target.getBoundingClientRect().top <= line) next = entry;
        }
        // On tall screens the last section can run out of space to reach the header.
        if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight) {
            next = entries[entries.length - 1];
        }
        headingTop = next.target.getBoundingClientRect().top;
        if (next === current) return;
        current?.link.removeAttribute('aria-current');
        next.link.setAttribute('aria-current', 'location');
        current = next;
        // Let keyboard users scroll the sidebar independently of the active section.
        if (nav.querySelector('a:focus-visible')) return;
        const item = next.link.getBoundingClientRect();
        const bounds = nav.getBoundingClientRect();
        if (item.bottom > bounds.bottom) nav.scrollTop += item.bottom - bounds.bottom;
        if (item.top < bounds.top) nav.scrollTop -= bounds.top - item.top;
    }
    function schedule() {
        if (!pending) requestAnimationFrame(highlight);
        pending = true;
    }
    // WebKit can move a category away from the sticky header when translations reflow.
    RR.onChange(() => {
        if (nav.offsetWidth && current && Math.abs(headingTop - header.offsetHeight) <= 48) {
            window.scrollBy(0, current.target.getBoundingClientRect().top - headingTop);
        }
        schedule();
    });
    new ResizeObserver(schedule).observe(document.querySelector('.app-chapters'));
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    highlight();
})();
