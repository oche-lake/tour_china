(() => {
    'use strict';

    const byId = id => document.getElementById(id);

    function create(tag, cls) {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (tag === 'button') node.type = 'button';
        return node;
    }

    // Data is literal text. The language switch controls only the paired spans.
    function bilingual(tag, cls, zh, en) {
        if (typeof en !== 'string' || !en.trim()) throw new Error('Missing English translation for ' + zh);
        const node = create(tag, cls);
        for (const [lang, value] of [['en', en], ['zh', zh]]) {
            const span = create('span', 'tr');
            span.lang = lang;
            span.textContent = value;
            node.append(span);
        }
        return node;
    }

    function label(tag, cls, key) {
        const node = create(tag, cls);
        node.dataset.i18n = key;
        node.textContent = RR.t(key);
        return node;
    }

    // Both sets of tabs keep the original array order. Only the selected tab
    // participates in the normal Tab sequence. Arrow keys move within the row.
    function tabs(tablist, container, prefix, entries, onSelect) {
        const controls = [];
        const panels = [];
        function select(index) {
            controls.forEach((control, i) => {
                control.setAttribute('aria-selected', i === index);
                control.tabIndex = i === index ? 0 : -1;
                panels[i].hidden = i !== index;
            });
            onSelect?.(index);
        }
        entries.forEach(({tab, panel}, index) => {
            tab.id = `${prefix}-tab-${index}`;
            panel.id = `${prefix}-panel-${index}`;
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-controls', panel.id);
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-labelledby', tab.id);
            panel.tabIndex = 0;
            tab.addEventListener('click', () => select(index));
            tab.addEventListener('keydown', event => {
                const count = controls.length;
                const next = {
                    ArrowLeft: (index - 1 + count) % count,
                    ArrowRight: (index + 1) % count,
                    Home: 0,
                    End: count - 1
                }[event.key];
                if (typeof next !== 'number') return;
                event.preventDefault();
                select(next);
                controls[next].focus();
            });
            controls.push(tab);
            panels.push(panel);
            tablist.append(tab);
            container.append(panel);
        });
        select(0);
        return select;
    }

    function appendPlaceLink(row, item) {
        if (!item.place) return;
        const link = label('a', 'event-map-link', 'history.seeMap');
        link.href = 'html/travel.html?city=' + encodeURIComponent(item.place) + '#map';
        row.append(link);
    }

    function record(item, section, figureName) {
        const row = create('li', 'record');
        const title = create('h3', 'record-heading');
        title.append(section === 'leaders' ? figureName(item.name, item.name_en)
            : bilingual('span', 'record-name', item.name, item.name_en),
            bilingual('span', 'record-date', item.years ?? item.date, item.years_en ?? item.date_en));
        row.append(title);
        if (section === 'treaties') {
            const terms = create('ul', 'terms');
            item.content.forEach((term, i) => terms.append(bilingual('li', '', term, item.content_en[i])));
            row.append(terms, bilingual('p', 'outcome', item.impact, item.impact_en));
        } else if (section === 'leaders') {
            row.append(bilingual('p', 'record-role', item.role, item.role_en),
                bilingual('p', '', item.note, item.note_en));
        } else {
            row.append(bilingual('p', 'record-role', item.parties ?? item.leader, item.parties_en ?? item.leader_en),
                bilingual('p', 'outcome', item.result, item.result_en),
                bilingual('p', '', item.description, item.description_en));
        }
        appendPlaceLink(row, item);
        return row;
    }

    function periodPanel(period, index, figureName) {
        const panel = create('div', 'period-panel');
        const heading = create('header', 'period-intro');
        const title = bilingual('h2', '', period.period, period.period_en);
        title.tabIndex = -1;
        const takeaway = create('div', 'takeaway');
        takeaway.append(label('b', '', 'history.takeaway'),
            bilingual('p', '', period.summary, period.summary_en));
        heading.append(title, takeaway,
            bilingual('p', '', period.overview, period.overview_en));
        const columns = create('div', 'period-columns');
        const topics = create('div');
        const list = create('div', 'topic-tabs');
        list.setAttribute('role', 'tablist');
        list.dataset.i18nAria = 'modern.topics';
        const content = create('div');
        const entries = [];
        for (const [key, titleKey] of [
            ['wars', 'modern.wars'], ['treaties', 'modern.treaties'],
            ['uprisings', 'modern.uprisings'], ['leaders', 'modern.leaders']
        ]) {
            const items = period[key];
            if (!items?.length) continue;
            const tab = label('button', 'topic-tab', titleKey);
            const count = create('span');
            count.textContent = items.length;
            tab.append(count);
            const group = create('div');
            const rows = create('ul', 'records');
            for (const item of items) rows.append(record(item, key, figureName));
            group.append(rows);
            entries.push({tab, panel: group});
        }
        if (entries.length) {
            tabs(list, content, `topic-${index}`, entries);
            topics.append(list, content);
            columns.append(topics);
        }

        if (period.key_events?.length) {
            const events = create('section', 'key-events');
            events.id = `events-${index}`;
            const title = label('h3', '', 'modern.events');
            const count = create('span');
            count.textContent = period.key_events.length;
            title.append(count);
            const sequence = create('ol', 'event-line');
            for (const item of period.key_events) {
                const li = create('li');
                li.append(bilingual('span', 'event-date', item.date, item.date_en),
                    bilingual('h4', '', item.event, item.event_en),
                    bilingual('p', '', item.description, item.description_en));
                appendPlaceLink(li, item);
                sequence.append(li);
            }
            events.append(title, sequence);
            columns.append(events);
            if (entries.length) {
                const jump = create('a', 'event-jump');
                jump.append(label('span', '', 'modern.events'), ' ↓');
                jump.href = '#' + events.id;
                heading.append(jump);
            }
        }
        panel.append(heading, columns);
        return panel;
    }

    function renderPeriods(periods, figureName) {
        const entries = periods.map((period, index) => {
            const tab = create('button', 'period-tab');
            tab.append(bilingual('span', 'period-years', period.period_years, period.period_years_en),
                bilingual('span', 'period-label', period.period, period.period_en));
            if (period.overlaps) {
                tab.classList.add('overlap');
                tab.setAttribute('aria-describedby', 'timeline-note');
            }
            return {tab, panel: periodPanel(period, index, figureName)};
        });
        const previous = byId('period-prev');
        const next = byId('period-next');
        const position = byId('period-position');
        let current = 0;
        function updatePosition() {
            position.lang = RR.lang === 'zh' ? 'zh' : 'en';
            position.textContent = RR.t('modern.position', {current: current + 1, total: entries.length});
        }
        // Tab clicks, arrow keys, deep links and the pager all select the same panel.
        const select = tabs(byId('period-tabs'), byId('period-panels'), 'period', entries, index => {
            current = index;
            previous.disabled = index === 0;
            next.disabled = index === entries.length - 1;
            updatePosition();
        });
        function goTo(index) {
            select(index);
            const panel = entries[index].panel;
            panel.querySelector('h2').focus({preventScroll: true});
            panel.scrollIntoView({block: 'start'});
        }
        previous.addEventListener('click', () => goTo(current - 1));
        next.addEventListener('click', () => goTo(current + 1));
        RR.onChange(updatePosition);
    }

    function portrait(person, expanded) {
        const frame = create('span', 'portrait');
        frame.setAttribute('aria-hidden', 'true');
        frame.dataset.color = person.name.codePointAt(0) % 5;
        frame.textContent = Array.from(person.name)[0];
        if (person.image) {
            const img = new Image();
            img.alt = '';
            img.loading = expanded ? 'eager' : 'lazy';
            img.decoding = 'async';
            img.referrerPolicy = 'no-referrer';
            img.onerror = () => img.remove();
            img.src = person.image;
            frame.append(img);
        }
        return frame;
    }

    function biography(person, expanded = false) {
        const tag = expanded ? 'div' : 'span';
        const bio = create(tag, 'biography');
        const head = create(tag, 'person-head');
        const info = create(tag, 'person-info');
        const name = bilingual(expanded ? 'h2' : 'strong', 'person-name', person.name, person.name_en);
        if (expanded) {
            name.id = 'profile-name';
            name.tabIndex = -1;
        }
        // The supplied file uses null death dates for living people.
        const living = person.alive ?? (person.death === null);
        const dates = create('span', 'lifespan');
        dates.textContent = person.death == null ? person.birth : person.birth + '–' + person.death;
        if (living) dates.append(label('span', 'living', 'modern.living'));
        info.append(name, dates, bilingual('span', 'occupation', person.role ?? person.title, person.role_en ?? person.title_en));
        head.append(portrait(person, expanded), info);
        bio.append(head, bilingual('span', 'classification', person.category ?? person.field, person.category_en ?? person.field_en));
        if (expanded && person.themes?.length) {
            const list = create('div', 'profile-themes');
            list.append(label('b', '', 'modern.themes'));
            person.themes.forEach((theme, i) => list.append(bilingual('span', 'honor', theme, person.themes_en[i])));
            bio.append(list);
        }
        if (person.honors?.length) {
            const honors = create('span', 'honors');
            person.honors.forEach((honor, i) => honors.append(bilingual('span', 'honor', honor, person.honors_en[i])));
            bio.append(honors);
        }
        bio.append(bilingual('span', 'bio-note', person.note ?? person.contribution, person.note_en ?? person.contribution_en));
        if (person.famous_quote) bio.append(bilingual('span', 'quotation', person.famous_quote, person.famous_quote_en));
        return bio;
    }

    function profiles(figures, network) {
        const lookup = new Map(figures.map(person => [person.name, person]));
        const dialog = byId('profile');
        const content = byId('profile-content');
        const back = byId('profile-back');
        const trail = [];

        function figureName(name, en) {
            const match = lookup.get(name);
            if (!match) return bilingual('span', '', name, en);
            const link = bilingual('button', 'figure-link', name, en);
            link.setAttribute('aria-haspopup', 'dialog');
            link.addEventListener('click', () => open(match));
            return link;
        }

        function show(person) {
            content.replaceChildren(biography(person, true));
            const groups = network.filter(group => group.parties.includes(person.name));
            if (groups.length) {
                const section = create('section', 'relationships');
                section.append(label('h3', '', 'modern.relationships'));
                for (const group of groups) {
                    const row = create('div', 'relation');
                    const names = create('div', 'parties');
                    group.parties.forEach((name, i) => {
                        const en = group.parties_en[i];
                        names.append(name === person.name ? bilingual('strong', '', name, en) : figureName(name, en));
                    });
                    row.append(bilingual('h4', '', group.relation, group.relation_en), names,
                        bilingual('p', '', group.note, group.note_en));
                    section.append(row);
                }
                content.append(section);
            }
            RR.apply(content);
            back.hidden = trail.length < 2;
            if (!dialog.open) dialog.showModal();
            dialog.scrollTop = 0;
            byId('profile-name').focus({preventScroll: true});
        }

        function open(person) {
            trail.push(person);
            show(person);
        }

        back.addEventListener('click', () => {
            trail.pop();
            show(trail[trail.length - 1]);
        });
        dialog.addEventListener('close', () => { trail.length = 0; });
        dialog.addEventListener('click', event => {
            if (event.target === dialog) dialog.close();
        });
        return {open, figureName};
    }

    // Match names across spacing, hyphenation, apostrophes and tone marks.
    const normalize = name => name.normalize('NFKD').toLowerCase().replace(/[\p{Mark}\p{Dash_Punctuation}\s’']/gu, '');

    function cards(people, grid, open) {
        return people.map((person, index) => {
            const item = create('li');
            const card = create('button', 'person-card');
            card.setAttribute('aria-haspopup', 'dialog');
            const bio = biography(person);
            const name = bio.querySelector('.person-name');
            name.id = grid.id + '-name-' + index;
            card.setAttribute('aria-labelledby', name.id);
            card.append(bio);
            card.addEventListener('click', () => open(person));
            item.append(card);
            grid.append(item);
            return {item, person, names: [normalize(person.name), normalize(person.name_en)]};
        });
    }

    function figureFilters(group, choices, cls, allKey, choose) {
        for (const [zh, en] of [['', ''], ...choices]) {
            const control = zh ? create('button', cls) : label('button', cls, allKey);
            if (zh) control.append(bilingual('span', '', zh, en));
            control.setAttribute('aria-pressed', !zh);
            control.setAttribute('aria-controls', 'figure-grid');
            control.addEventListener('click', () => {
                for (const button of group.children) button.setAttribute('aria-pressed', button === control);
                choose(zh);
            });
            group.append(control);
        }
    }

    function directory(figures, scientists, open) {
        const figureCards = cards(figures, byId('figure-grid'), open);
        const scientistCards = cards(scientists, byId('scientist-grid'), open);
        const search = byId('name-search');
        const picker = byId('category-picker');
        const field = byId('field-filter');
        const categories = new Map(figures.map(p => [p.category, p.category_en]));
        const themes = new Map(figures.flatMap(p => p.themes.map((zh, i) => [zh, p.themes_en[i]])));
        const fields = new Map(scientists.map(p => [p.field, p.field_en]));
        let category = '';
        let theme = '';

        // Native focus scrolling can leave the top of a tall card behind the sticky search.
        byId('people').addEventListener('focusin', ({target}) => {
            if (!target.matches('.person-card:focus-visible')) return;
            requestAnimationFrame(() => {
                if (document.activeElement !== target) return;
                const top = byId('directory-bar').getBoundingClientRect().bottom + 6;
                const card = target.getBoundingClientRect();
                if (card.top < top) window.scrollBy(0, card.top - top);
            });
        });

        function update() {
            const query = normalize(search.value);
            function apply(entries, matches) {
                let count = 0;
                for (const {item, person, names} of entries) {
                    item.hidden = !names.some(name => name.includes(query)) || !matches(person);
                    if (!item.hidden) count++;
                }
                return count;
            }
            const figureCount = apply(figureCards, p =>
                (!category || p.category === category) && (!theme || p.themes.includes(theme)));
            const scientistCount = apply(scientistCards, p => !field.value || p.field === field.value);
            byId('figure-count').textContent = figureCount;
            byId('scientist-count').textContent = scientistCount;
            byId('no-figures').hidden = figureCount > 0;
            byId('no-scientists').hidden = scientistCount > 0;
            const status = byId('search-status');
            status.lang = RR.lang === 'zh' ? 'zh' : 'en';
            status.textContent = RR.t('modern.counts', {figures: figureCount, scientists: scientistCount});
            const current = byId('current-category');
            current.replaceChildren(category
                ? bilingual('span', '', category, categories.get(category))
                : label('span', '', 'modern.all'));
            return {figureCount, scientistCount};
        }

        const narrow = matchMedia('(max-width: 640px)');
        picker.open = !narrow.matches;
        figureFilters(byId('theme-filters'), themes, 'theme-filter', 'modern.allThemes', value => {
            theme = value;
            update();
        });
        figureFilters(byId('category-filters'), categories, 'category-filter', 'modern.all', value => {
            category = value;
            update();
            if (narrow.matches) {
                picker.open = false;
                const summary = picker.querySelector('summary');
                summary.focus({preventScroll: true});
                byId('figures').scrollIntoView();
                if (summary.matches(':focus-visible')) summary.scrollIntoView({block: 'nearest'});
            }
        });
        // Native options accept plain text. Keep the original field as the stable value.
        for (const value of fields.keys()) field.add(new Option(value, value));
        function refreshLanguage() {
            for (const option of field.options) {
                const zh = option.value;
                if (!zh) continue;
                const en = fields.get(zh);
                option.lang = RR.lang === 'zh' ? 'zh' : 'en';
                option.textContent = RR.lang === 'both' ? en + ' · ' + zh : RR.lang === 'zh' ? zh : en;
            }
            update();
        }
        RR.onChange(refreshLanguage);
        field.addEventListener('change', update);
        // Wait until a Chinese input method has committed the name before moving the page.
        function searchByName() {
            const bar = byId('directory-bar').getBoundingClientRect();
            const inScience = byId('scientists').getBoundingClientRect().top <= bar.bottom + 40;
            const {figureCount, scientistCount} = update();
            const showScience = scientistCount && (inScience || !figureCount);
            byId(showScience ? 'scientists' : 'figures').scrollIntoView({block: 'start'});
        }
        search.addEventListener('compositionend', searchByName);
        search.addEventListener('input', event => {
            if (!event.isComposing) searchByName();
        });
        refreshLanguage();
    }

    function followSectionLink() {
        if (!location.hash) return;
        const target = byId(location.hash.slice(1));
        if (target?.classList.contains('key-events')) {
            const panel = target.closest('.period-panel');
            byId(panel.getAttribute('aria-labelledby')).click();
            target.scrollIntoView();
        } else if (['#timeline', '#figures', '#scientists'].includes(location.hash)) {
            target.scrollIntoView();
        }
    }

    function render(data) {
        for (const [id, key] of [
            ['history-title', 'title'], ['history-scope', 'scope'], ['reference-date', 'reference_date'],
            ['timeline-note', 'timeline_note'], ['territory-note', 'territory_note'], ['alive-rule', 'alive_rule']
        ]) {
            byId(id).replaceChildren(bilingual('span', '', data[key], data[key + '_en']));
        }
        for (const [key, note] of Object.entries(data.image_notes)) {
            if (!key.endsWith('_en')) byId('image-notes').append(bilingual('p', '', note, data.image_notes[key + '_en']));
        }
        const {open, figureName} = profiles(data.figures, data.relationship_network);
        renderPeriods(data.periods, figureName);
        directory(data.figures, data.scientists, open);
        RR.apply(byId('reader'));
        byId('people-shortcuts').hidden = false;
        byId('reader').hidden = false;
        // The initial URL and browser history can both point to a hidden period.
        window.addEventListener('hashchange', followSectionLink);
        followSectionLink();
    }

    try {
        render(JSON.parse(byId('modern-data').textContent));
    } catch (error) {
        byId('load-error').hidden = false;
        console.error('Unable to display the embedded modern history data', error);
    }
})();
