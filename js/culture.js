// Each topic has its own page. Keep old shared links working after the split.
window.CultureGuide = (() => {
    const current = document.querySelector('.culture-links [aria-current]');
    function updateTitle() {
        const topic = RR.pick(...Array.from(current.querySelectorAll('.tr'), span => span.textContent));
        document.title = topic + ' · ' + RR.t('nav.culture') + ' | Roots & Routes';
    }
    updateTitle();
    RR.onChange(updateTitle);

    function element(tag, className, en, zh) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (en !== undefined) {
            node.append(RR.pair(en, zh));
            if (en === zh) node.classList.add('same-label');
        }
        return node;
    }

    function artwork(folder, entry, name) {
        const frame = element('span', 'artwork');
        frame.setAttribute('aria-hidden', 'true');
        const fallback = () => { frame.textContent = name.slice(0, 1); };
        if (entry) {
            const img = new Image();
            img.alt = '';
            img.loading = 'lazy';
            img.decoding = 'async';
            img.addEventListener('error', fallback, {once: true});
            img.src = '../img/' + folder + '/' + entry.file;
            frame.append(img);
        } else fallback();
        return frame;
    }

    function catalog(render) {
        const section = document.querySelector('.catalog');
        const views = section.querySelectorAll('.catalog-view');
        const nav = section.querySelector('.catalog-views');

        function showView() {
            const id = location.hash.slice(1);
            if (section.id === 'music') {
                if (['traditions', 'tea', 'craft', 'new-year'].includes(id)) {
                    location.replace('traditions.html' + location.hash);
                    return false;
                }
                if (id === 'games' || id.startsWith('game-')) {
                    location.replace('games.html' + location.hash);
                    return false;
                }
            }
            const active = document.getElementById(id)?.closest('.catalog-view') || views[0];
            for (const view of views) view.hidden = view !== active;
            for (const link of nav.querySelectorAll('a')) {
                const key = active === views[0] ? section.id : active.id;
                if (link.hash === '#' + key) link.setAttribute('aria-current', 'page');
                else link.removeAttribute('aria-current');
            }
            section.querySelector('.catalog-count').hidden = active.id === 'game-history';
            return true;
        }
        window.addEventListener('hashchange', showView);
        if (!showView()) return;

        // The build embeds the data here so the browser never needs a local JSON request.
        const data = JSON.parse(document.getElementById('catalog-data').textContent);
        const updated = data.source.meta.updatedAt;
        section.querySelector('.catalog-source').replaceChildren(
            element('strong', '', 'Updated ' + updated + ' · English draft for review',
                    '更新于 ' + updated + ' · 英文译文待校对'),
            element('p', '', data.en.meta.note, data.source.meta.note)
        );
        render(section, data);
        section.querySelector('.catalog-preview').hidden = true;
        section.querySelector('.catalog-content').hidden = nav.hidden = false;
    }

    return {element, artwork, catalog};
})();
