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
