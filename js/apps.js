(() => {
    const list = document.getElementById('checklist');
    const boxes = [...list.querySelectorAll('input')];
    const meter = list.querySelector('progress');
    const key = 'roots.checklist.v1';
    const status = document.getElementById('check-storage');

    function update() {
        const values = boxes.filter(box => box.checked).map(box => box.value);
        meter.max = boxes.length;
        meter.value = values.length;
        document.getElementById('progress').textContent = values.length + ' of ' + boxes.length + ' complete';
        return values;
    }

    function temporary() {
        status.textContent = 'Storage is unavailable. Checks only last on this page.';
    }
    try {
        const saved = JSON.parse(localStorage.getItem(key) || '[]');
        if (Array.isArray(saved)) boxes.forEach(box => box.checked = saved.includes(box.value));
        status.textContent = 'Progress stays in this browser.';
    } catch { temporary(); }
    update();
    list.addEventListener('change', () => {
        const values = update();
        try { localStorage.setItem(key, JSON.stringify(values)); }
        catch { temporary(); }
    });

    const clips = document.querySelectorAll('#phrases audio');
    clips.forEach(clip => clip.addEventListener('play', () => {
        clips.forEach(other => { if (other !== clip) other.pause(); });
    }));
})();

// Track the section beneath the sticky header, including changes to open app rows.
(() => {
    const nav = document.querySelector('.section-nav');
    const entries = Array.from(nav.querySelectorAll('a'), link => ({
        link, target: document.getElementById(link.hash.slice(1))
    }));
    const header = document.querySelector('.site-header');
    let current, pending = false;
    function highlight() {
        pending = false;
        if (!nav.offsetWidth) return;
        const line = header.offsetHeight + 48;
        let next = entries[0];
        for (const entry of entries) {
            if (entry.target.getBoundingClientRect().top <= line) next = entry;
        }
        // On tall screens the last section can run out of space to reach the header.
        if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight) {
            next = entries[entries.length - 1];
        }
        if (next === current) return;
        current?.link.removeAttribute('aria-current');
        next.link.setAttribute('aria-current', 'location');
        current = next;
    }
    function schedule() {
        if (!pending) requestAnimationFrame(highlight);
        pending = true;
    }
    new ResizeObserver(schedule).observe(document.querySelector('.app-chapters'));
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    highlight();
})();
