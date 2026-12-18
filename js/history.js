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

    function pair(zh, en, tag) {
        if (typeof en !== 'string' || !en.trim()) throw new Error(`Missing English translation for ${zh}`);
        const spans = `<span class="tr" lang="en">${text(en)}</span><span class="tr" lang="zh">${text(zh)}</span>`;
        return tag ? `<${tag}>${spans}</${tag}>` : spans;
    }

    function checkList(zh, en, field) {
        if (!Array.isArray(en) || en.length !== zh.length || en.some(v => typeof v !== 'string' || !v.trim())) {
            throw new Error(`Missing or mismatched English translations for ${field}`);
        }
    }

    function mapFigure({map}) {
        if (!/^[a-z-]+\.svg$/.test(map.image)) throw new Error('Invalid atlas image');
        checkList(map.labels, map.labels_en, 'map.labels');
        const src = '../img/history/' + map.image;
        const label = map.year
            ? pair(`公元${map.year < 0 ? '前' : ''}${Math.abs(map.year)}年`,
                Math.abs(map.year) + (map.year < 0 ? ' BCE' : ' CE'))
            : '<span data-i18n="map.sites">Sites and regional centers</span>';
        const en = text(map.labels_en.join(', ')).replaceAll('"', '&quot;') +
            '. The dashed blue line outlines present-day China, including Taiwan.';
        const zh = text(map.labels.join('、')).replaceAll('"', '&quot;') + '。蓝色虚线为现代中国轮廓，含台湾。';
        const legend = map.has_overlays
            ? '<span class="map-key" data-i18n="map.stripes">Stripes distinguish outlying jurisdictions from the core territory.</span>'
            : '';
        const credit = map.year
            ? '<span data-i18n="map.approx">Approximate boundaries</span> · <a href="https://github.com/DeanChensj/jiangshan-map"><span data-i18n="map.atlas">Jiangshan Atlas</span></a>'
            : '<span data-i18n="map.early">Early sites and regional centers are approximate.</span>';
        return `<figure class="territory-map">
    <a class="map-open" href="${src}">
        <img width="1520" height="1000" loading="lazy" src="${src}" alt="${en}" data-alt-en="${en}" data-alt-zh="${zh}" lang="en">
        <span class="map-caption"><b>${label}</b><span data-i18n="map.enlarge">Enlarge ↗</span></span>
    </a>
    <figcaption>
        <span class="map-key present-day-key" data-i18n="map.outline">Present-day China, including Taiwan</span>
        ${legend}${credit}
    </figcaption>
</figure>`;
    }

    function areaEstimate(area) {
        if (!area) return '';
        return `<details class="area-estimate">
    <summary><span data-i18n="map.area">Estimated peak area</span>${pair(area.display, area.display_en, 'b')}</summary>
    ${pair(area.note, area.note_en, 'p')}
</details>`;
    }

    function placeLink(city) {
        if (!city) return '';
        return `<a class="event-map-link" href="travel.html?city=${encodeURIComponent(city)}#map" data-i18n="history.seeMap">See it on the map →</a>`;
    }

    const handoff = `<a class="history-handoff" href="../modern-history.html">
        <span class="handoff-year">1840</span>
        <span><b data-i18n="history.modern">Modern History →</b>
        <small data-i18n="history.handoff">The modern timeline begins with the Opium War.</small></span>
    </a>`;

    function renderHistory(data, atlas) {
        const {dynasties} = data;
        if (!Array.isArray(dynasties) || !dynasties.length) throw new Error('Missing dynasties');
        const links = [];
        const panels = [];
        const ids = new Set();
        for (const [index, dynasty] of dynasties.entries()) {
            const {territory, emperors, core_events: events} = dynasty;
            const name = pair(dynasty.dynasty, dynasty.dynasty_en);
            const period = pair(dynasty.period, dynasty.period_en);
            const entry = atlas.dynasties.find(item =>
                item.dynasty === dynasty.dynasty && item.period === dynasty.period);
            if (!entry) throw new Error(`Missing map for ${dynasty.dynasty}`);
            const id = 'era-' + (anchors.get(dynasty.dynasty) || (index + 1));
            if (ids.has(id)) throw new Error(`Duplicate history link for ${dynasty.dynasty}`);
            ids.add(id);
            links.push(`<a href="#${id}">${name}<small>${period}</small></a>`);

            // Dates are display text. Rulers and events have independent source order.
            checkList(territory.key_regions, territory.key_regions_en, 'territory.key_regions');
            const regions = territory.key_regions.map((region, i) => pair(region, territory.key_regions_en[i], 'li'));
            const rulers = emperors.map(ruler => `<li>
    ${pair(ruler.name, ruler.name_en, 'strong')}
    <span class="reign">${pair(ruler.reign, ruler.reign_en)}</span>
    ${pair(ruler.note, ruler.note_en, 'p')}
</li>`);
            const moments = events.map(item => `<li>
    ${pair(item.event, item.event_en, 'strong')}
    <span class="event-date">${pair(item.date, item.date_en)}</span>
    ${pair(item.description, item.description_en, 'p')}${placeLink(item.place)}
</li>`);
            panels.push(`<article class="period" id="${id}" aria-labelledby="${id}-name">
    <div class="period-heading">
        <h3 id="${id}-name" tabindex="-1">${name}</h3>
        <p class="dynasty-date">${period}</p>
    </div>
    <div class="takeaway">
        <b data-i18n="history.takeaway">In one sentence</b>
        ${pair(dynasty.summary, dynasty.summary_en, 'p')}
    </div>
    <section class="territory">
        <h4><span data-i18n="history.territory">Territory</span></h4>
        <div class="territory-view">
${mapFigure(entry)}
            <div class="territory-copy">
                ${pair(territory.summary, territory.summary_en, 'p')}
                <ul class="regions" aria-label="Key regions" data-i18n-aria="history.regions">${regions.join('')}</ul>
                <p class="territory-notes">${pair(territory.notes, territory.notes_en)}</p>
${areaEstimate(entry.area_km2)}
            </div>
        </div>
    </section>
    <div class="story-grid">
        <section>
            <h4><span data-i18n="history.rulers">Rulers</span></h4>
            ${rulers.length ? `<ul class="rulers">${rulers.join('\n')}</ul>` : '<p><span data-i18n="history.noRulers">No rulers listed.</span></p>'}
        </section>
        <section>
            <h4><span data-i18n="history.events">Key events</span></h4>
            ${moments.length ? `<ol class="events">${moments.join('\n')}</ol>` : '<p><span data-i18n="history.noEvents">No events listed.</span></p>'}
        </section>
    </div>${id === 'era-qing' ? '\n    ' + handoff : ''}
</article>`);
        }
        return `${pair(data.title, data.title_en, 'h2')}
<p class="timeline-intro">${pair(data.scope, data.scope_en)}</p>
<p id="history-missing" role="status" hidden><span data-i18n="history.missing">This period has no separate entry in the current timeline. Choose a period below.</span></p>
<div class="chronicle" id="chronicle">
    <details class="dynasty-menu" open>
        <summary><span data-i18n="history.timeline">Timeline</span></summary>
        <div class="dynasty-search" hidden>
            <label for="find-era"><span data-i18n="history.find">Find a dynasty, ruler, region or event</span></label>
            <input id="find-era" type="search" autocomplete="off" aria-controls="era-links">
            <p id="era-count" role="status"></p>
        </div>
        <nav class="dynasties" id="era-links" aria-label="Periods" data-i18n-aria="history.periods">
${links.join('\n')}
        </nav>
    </details>
    <div class="periods">
${panels.join('\n')}
        <div class="pager" hidden>
            <a id="earlier" rel="prev"></a>
            <a id="later" rel="next"></a>
        </div>
    </div>
</div>`;
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = renderHistory;
        return;
    }

    // As with the rest of the interface, compact labels use English in both mode.
    const activeLanguage = () => RR.lang === 'zh' ? 'zh' : 'en';
    const activeSpan = parent => parent.querySelector(`.tr[lang="${activeLanguage()}"]`);

    function activateTimeline() {
        const timeline = document.querySelector('#chronicle');
        const menu = timeline.querySelector('.dynasty-menu');
        const nav = menu.querySelector('.dynasties');
        const missing = document.getElementById('history-missing');
        const search = menu.querySelector('#find-era');
        const status = menu.querySelector('#era-count');
        const mobile = matchMedia('(max-width: 850px)');
        const normalize = s => s.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f\s'’–—-]/g, '');
        const entries = [...nav.querySelectorAll('a')].map(link => {
            const panel = document.getElementById(link.hash.slice(1));
            const title = panel.querySelector('h3');
            // Index each language separately, including spans currently hidden by CSS.
            const names = [...title.querySelectorAll('.tr')].map(span => normalize(span.textContent));
            const terms = [...panel.querySelectorAll('strong .tr, .regions .tr, .dynasty-date .tr, .reign .tr, .event-date .tr')]
                .map(span => normalize(span.textContent));
            terms.push(...names, normalize(link.hash.slice(5)));
            return {link, panel, title, terms, names};
        });
        let current;
        function updateCount() {
            const count = entries.filter(entry => !entry.link.hidden).length;
            status.lang = activeLanguage();
            if (!normalize(search.value)) status.textContent = '';
            else if (!count) status.textContent = RR.t('history.none');
            else status.textContent = count === 1 ? RR.t('history.result', {count}) : RR.t('history.results', {count});
        }
        function filter() {
            const query = normalize(search.value);
            for (const entry of entries) {
                entry.link.hidden = !entry.terms.some(term => term.includes(query));
            }
            updateCount();
            nav.scrollTop = 0;
        }
        function reveal() {
            const row = current.link.getBoundingClientRect();
            const box = nav.getBoundingClientRect();
            if (row.top < box.top || row.bottom > box.bottom) {
                nav.scrollTop += row.top - box.top - box.height / 3;
            }
        }
        function pager(id, entry) {
            const link = document.getElementById(id);
            link.hidden = !entry;
            link.lang = activeLanguage();
            link.replaceChildren();
            link.removeAttribute('href');
            if (entry) {
                link.href = entry.link.hash;
                const label = document.createElement('span');
                label.dataset.i18n = id === 'earlier' ? 'history.earlier' : 'history.later';
                const name = activeSpan(entry.title).textContent;
                if (id === 'earlier') link.append(label, ' · ', name);
                else link.append(name, ' · ', label);
                RR.apply(link);
            }
        }
        function updatePager() {
            const index = entries.indexOf(current);
            pager('earlier', entries[index - 1]);
            pager('later', entries[index + 1]);
        }
        RR.onChange(() => {
            updateCount();
            updatePager();
            if (menu.open && !search.value) reveal();
        });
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
            updatePager();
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
            const match = entries.find(item => item.names.includes(query)) ||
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
        const links = document.querySelectorAll('.map-open');
        const viewport = viewer?.querySelector('.atlas-viewport');
        const image = viewport?.querySelector('img');
        let selected;
        function updateMapLanguage() {
            const language = activeLanguage();
            for (const link of links) {
                const thumbnail = link.querySelector('img');
                thumbnail.alt = language === 'zh' ? thumbnail.dataset.altZh : thumbnail.dataset.altEn;
                thumbnail.lang = language;
            }
            if (!selected) return;
            const heading = viewer.querySelector('h2');
            const date = selected.querySelector('b');
            const caption = viewer.querySelector('.atlas-date');
            heading.textContent = activeSpan(selected.closest('.period').querySelector('h3')).textContent;
            caption.textContent = (activeSpan(date) || date).textContent;
            image.alt = selected.querySelector('img').alt;
            image.lang = heading.lang = caption.lang = language;
        }
        updateMapLanguage();
        RR.onChange(updateMapLanguage);
        if (!viewer?.showModal) return; // The image links also work without a dialog.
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
        for (const link of links) {
            link.setAttribute('aria-haspopup', 'dialog');
            link.addEventListener('click', event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                selected = link;
                image.src = link.href;
                updateMapLanguage();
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
        RR.apply(document.getElementById('timeline'));
        activateTimeline();
        activateMaps();
    }
    start();
})();
