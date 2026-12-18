// The browser and the static offline page use the same renderer.
(() => {
    // Keep existing links working. These slugs are for navigation only.
    const anchors = new Map(Object.entries({
        文明起源与早期国家: 'origins', 夏: 'xia', 商: 'shang', 西周: 'western-zhou',
        春秋: 'spring-autumn', 战国: 'warring', 秦: 'qin', 西汉: 'western-han',
        东汉: 'eastern-han', 三国: 'three-kingdoms', 西晋: 'western-jin',
        东晋: 'eastern-jin', 南北朝: 'north-south', 隋: 'sui', 唐: 'tang',
        北宋: 'northern-song', 南宋: 'southern-song', 元: 'yuan', 明: 'ming',
        '清（1840年前）': 'qing'
    }));

    function text(value) {
        if (typeof value !== 'string' || !value.trim()) throw new Error('Missing history text');
        return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    }

    function mapFigure({map}) {
        if (!/^[a-z-]+\.svg$/.test(map.image)) throw new Error('Invalid atlas image');
        const src = '../img/history/' + map.image;
        const label = map.year
            ? Math.abs(map.year) + (map.year < 0 ? ' BCE' : ' CE')
            : 'Sites and regional centers';
        const alt = text(map.labels.join('、')).replaceAll('"', '&quot;');
        const legend = map.has_overlays
            ? '<span class="map-key">Stripes distinguish outlying jurisdictions from the core territory.</span>'
            : '';
        return `<figure class="territory-map">
    <a class="map-open" href="${src}">
        <img width="1520" height="1000" loading="lazy" src="${src}" alt="${alt}。蓝色虚线为现代中国轮廓，含台湾。" lang="zh">
        <span class="map-caption"><b>${label}</b><span>Enlarge ↗</span></span>
    </a>
    <figcaption>
        <span class="map-key present-day-key">Present-day China, including Taiwan</span>
${legend}
        ${map.year ? 'Approximate boundaries · <a href="https://github.com/DeanChensj/jiangshan-map">江山时序 Jiangshan Atlas</a>' : 'Early sites and regional centers are approximate.'}
    </figcaption>
</figure>`;
    }

    function areaEstimate(area) {
        if (!area) return '';
        return `<details class="area-estimate">
    <summary>Estimated peak area <b lang="zh">${text(area.display)}</b></summary>
    <p lang="zh">${text(area.note)}</p>
</details>`;
    }

    function renderHistory({title, scope, dynasties}, atlas) {
        if (!Array.isArray(dynasties) || !dynasties.length) throw new Error('Missing dynasties');
        const links = [];
        const panels = [];
        const ids = new Set();
        for (const [index, dynasty] of dynasties.entries()) {
            const {territory, emperors, core_events: events} = dynasty;
            const name = text(dynasty.dynasty);
            const period = text(dynasty.period);
            const entry = atlas.dynasties.find(item =>
                item.dynasty === dynasty.dynasty && item.period === dynasty.period);
            const id = 'era-' + (anchors.get(dynasty.dynasty) || (index + 1));
            if (ids.has(id)) throw new Error(`Duplicate history link for ${name}`);
            ids.add(id);
            links.push(`<a lang="zh" href="#${id}">${name}<small>${period}</small></a>`);

            // Dates are display text. Rulers and events have independent source order.
            const regions = territory.key_regions.map(region => `<li>${text(region)}</li>`);
            const rulers = emperors.map(ruler => `<li>
    <strong>${text(ruler.name)}</strong>
    <span class="reign">${text(ruler.reign)}</span>
    <p>${text(ruler.note)}</p>
</li>`);
            const moments = events.map(item => `<li>
    <strong>${text(item.event)}</strong>
    <span class="event-date">${text(item.date)}</span>
    <p>${text(item.description)}</p>
</li>`);
            panels.push(`<article class="period" id="${id}" aria-labelledby="${id}-name">
    <h3 id="${id}-name" tabindex="-1" lang="zh">${name}</h3>
    <p class="dynasty-date" lang="zh">${period}</p>
    <section class="territory">
        <h4>Territory</h4>
        <div class="territory-view">
${entry ? mapFigure(entry) : ''}
            <div class="territory-copy">
                <p lang="zh">${text(territory.summary)}</p>
                <ul class="regions" lang="zh" aria-label="主要地区">${regions.join('')}</ul>
                <p class="territory-notes" lang="zh">${text(territory.notes)}</p>
${areaEstimate(entry?.area_km2)}
            </div>
        </div>
    </section>
    <div class="story-grid">
        <section>
            <h4>Rulers</h4>
            ${rulers.length ? `<ul class="rulers" lang="zh">${rulers.join('\n')}</ul>` : '<p>No rulers listed.</p>'}
        </section>
        <section>
            <h4>Key events</h4>
            ${moments.length ? `<ol class="events" lang="zh">${moments.join('\n')}</ol>` : '<p>No events listed.</p>'}
        </section>
    </div>
</article>`);
        }
        return `<h2 lang="zh">${text(title)}</h2>
<p class="timeline-intro" lang="zh">${text(scope)}</p>
<p id="history-missing" role="status" hidden>This period has no separate entry in the current timeline. Choose a period below.</p>
<div class="chronicle" id="chronicle">
    <details class="dynasty-menu" open>
        <summary>Timeline</summary>
        <div class="dynasty-search" hidden>
            <label for="find-era">Find a dynasty, ruler, region or event</label>
            <input id="find-era" type="search" autocomplete="off" aria-controls="era-links">
            <p id="era-count" role="status"></p>
        </div>
        <nav class="dynasties" id="era-links" aria-label="Periods">
${links.join('\n')}
        </nav>
    </details>
    <div class="periods">
${panels.join('\n')}
        <div class="pager" hidden>
            <a id="earlier" lang="zh" rel="prev"></a>
            <a id="later" lang="zh" rel="next"></a>
        </div>
    </div>
</div>`;
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = renderHistory;
        return;
    }

    function activateTimeline() {
        const timeline = document.querySelector('#chronicle');
        const menu = timeline.querySelector('.dynasty-menu');
        const nav = menu.querySelector('.dynasties');
        const missing = document.getElementById('history-missing');
        const search = menu.querySelector('#find-era');
        const status = menu.querySelector('#era-count');
        const mobile = matchMedia('(max-width: 850px)');
        const normalize = s => s.toLowerCase().replace(/[\s-]/g, '');
        const entries = [...nav.querySelectorAll('a')].map(link => {
            const panel = document.getElementById(link.hash.slice(1));
            const title = panel.querySelector('h3');
            const terms = [...panel.querySelectorAll('h3, strong, .regions li, .dynasty-date, .event-date')]
                .map(node => normalize(node.textContent));
            terms.push(normalize(link.hash.slice(5)));
            return {link, panel, title, terms};
        });
        let current;
        function filter() {
            const query = normalize(search.value);
            let total = 0;
            for (const entry of entries) {
                entry.link.hidden = !entry.terms.some(term => term.includes(query));
                if (!entry.link.hidden) total++;
            }
            status.textContent = query ? (total ? total + (total === 1 ? ' result' : ' results') : 'No matches.') : '';
            nav.scrollTop = 0;
        }
        function reveal() {
            const row = current.link.getBoundingClientRect();
            const box = nav.getBoundingClientRect();
            if (row.top < box.top || row.bottom > box.bottom) {
                nav.scrollTop += row.top - box.top - box.height / 3;
            }
        }
        function pager(id, entry, prefix, suffix) {
            const link = document.getElementById(id);
            link.hidden = !entry;
            if (entry) {
                link.href = entry.link.hash;
                link.textContent = prefix + entry.title.textContent + suffix;
            }
        }
        function select(entry, jump) {
            current = entry;
            missing.hidden = true;
            for (const item of entries) {
                item.panel.hidden = item !== entry;
                if (item === entry) item.link.setAttribute('aria-current', 'location');
                else item.link.removeAttribute('aria-current');
            }
            search.value = '';
            filter();
            menu.open = !mobile.matches;
            reveal();
            const index = entries.indexOf(entry);
            pager('earlier', entries[index - 1], '← ', '');
            pager('later', entries[index + 1], '', ' →');
            if (jump) {
                entry.title.focus({preventScroll:true});
                timeline.scrollIntoView({block:'start', behavior:'instant'});
            }
        }
        function fromHash() {
            const entry = entries.find(item => item.link.hash === location.hash);
            if (entry) select(entry, true);
            else if (!current || !location.hash) select(entries[0], false);
            missing.hidden = !!entry || !location.hash.startsWith('#era-');
            if (!missing.hidden) {
                menu.open = true;
                missing.scrollIntoView();
            }
            if (location.hash === '#history-sources') document.getElementById('history-sources').scrollIntoView();
        }
        menu.querySelector('.dynasty-search').hidden = false;
        timeline.querySelector('.pager').hidden = false;
        search.addEventListener('input', filter);
        search.addEventListener('keydown', event => {
            if (event.key !== 'Enter' || event.isComposing) return;
            const query = normalize(search.value);
            const match = entries.find(item => normalize(item.title.textContent) === query) ||
                entries.find(item => !item.link.hidden);
            match?.link.click();
        });
        document.addEventListener('click', event => {
            const link = event.target.closest('a[href^="#era-"]');
            if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            const entry = entries.find(item => item.link.hash === link.hash);
            if (!entry) return;
            event.preventDefault();
            if (location.hash !== link.hash) history.pushState(null, '', link.hash);
            select(entry, true);
        });
        window.addEventListener('hashchange', fromHash);
        mobile.addEventListener('change', () => { menu.open = !mobile.matches; });
        menu.addEventListener('toggle', () => { if (menu.open && !search.value) reveal(); });
        fromHash();
    }

    function activateMaps() {
        const viewer = document.getElementById('atlas-viewer');
        if (!viewer?.showModal) return; // The image links also work without a dialog.
        const viewport = viewer.querySelector('.atlas-viewport');
        const image = viewport.querySelector('img');
        const aspect = Number(image.getAttribute('width')) / Number(image.getAttribute('height'));
        const zoomIn = viewer.querySelector('[data-zoom="in"]');
        const zoomOut = viewer.querySelector('[data-zoom="out"]');
        const reset = viewer.querySelector('[data-zoom="reset"]');
        let zoom;
        function resize(next) {
            const cx = (viewport.scrollLeft + viewport.clientWidth / 2) / viewport.scrollWidth;
            const cy = (viewport.scrollTop + viewport.clientHeight / 2) / viewport.scrollHeight;
            zoom = Math.min(4, Math.max(1, next));
            const fit = Math.min(viewport.clientWidth, viewport.clientHeight * aspect);
            image.style.width = Math.floor(fit * zoom) + 'px';
            zoomIn.disabled = zoom === 4;
            zoomOut.disabled = reset.disabled = zoom === 1;
            viewport.scrollLeft = cx * viewport.scrollWidth - viewport.clientWidth / 2;
            viewport.scrollTop = cy * viewport.scrollHeight - viewport.clientHeight / 2;
        }
        for (const link of document.querySelectorAll('.map-open')) {
            link.setAttribute('aria-haspopup', 'dialog');
            link.addEventListener('click', event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                image.src = link.href;
                image.alt = link.querySelector('img').alt;
                viewer.querySelector('h2').textContent = link.closest('.period').querySelector('h3').textContent;
                viewer.querySelector('.atlas-date').textContent = link.querySelector('b').textContent;
                viewer.showModal();
                resize(1);
            });
        }
        zoomIn.onclick = () => resize(zoom * 2);
        zoomOut.onclick = () => resize(zoom / 2);
        reset.onclick = () => resize(1);
        window.addEventListener('resize', () => { if (viewer.open) resize(zoom); });
        viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
        // Native scrolling handles touch and the keyboard. Add drag for mouse users.
        viewport.addEventListener('pointerdown', event => {
            if (event.pointerType === 'mouse' && event.button === 0 && zoom > 1) {
                viewport.setPointerCapture(event.pointerId);
            }
        });
        viewport.addEventListener('pointermove', event => {
            if (event.pointerType === 'mouse' && viewport.hasPointerCapture(event.pointerId)) {
                viewport.scrollBy(-event.movementX, -event.movementY);
            }
        });
    }

    async function loadJSON(url) {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`History request failed (${response.status})`);
        return response.json();
    }

    async function start() {
        // Local files and offline readers can use the pre-rendered timeline directly.
        if (location.protocol !== 'file:') {
            try {
                const [data, atlas] = await Promise.all([
                    loadJSON('../data/history.json'),
                    loadJSON('../data/history-maps.json')
                ]);
                document.getElementById('timeline').innerHTML = renderHistory(data, atlas);
            } catch (error) {
                console.warn('Using the bundled history timeline.', error);
                document.getElementById('history-status').hidden = false;
            }
        }
        activateTimeline();
        activateMaps();
    }
    start();
})();
