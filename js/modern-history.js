(() => {
    'use strict';

    const byId = id => document.getElementById(id);

    // All text from the file, including dates and image notes, is literal text.
    function element(tag, className, value) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (value != null) node.textContent = value;
        return node;
    }

    function chinese(tag, className, value) {
        const node = element(tag, className, value);
        node.lang = 'zh';
        return node;
    }

    function button(className, label) {
        const node = element('button', className, label);
        node.type = 'button';
        return node;
    }

    // Both sets of tabs keep the original array order. Only the selected tab
    // participates in the normal Tab sequence. Arrow keys move within the row.
    function tabs(tablist, container, prefix, entries) {
        const controls = [];
        const panels = [];
        function select(index) {
            controls.forEach((control, i) => {
                control.setAttribute('aria-selected', i === index);
                control.tabIndex = i === index ? 0 : -1;
                panels[i].hidden = i !== index;
            });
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
    }

    function record(item, section, figureName) {
        const row = element('li', 'record');
        const title = chinese('h3', 'record-heading');
        title.append(section === 'leaders' ? figureName(item.name) : item.name,
            element('span', 'record-date', item.years ?? item.date));
        row.append(title);
        if (section === 'treaties') {
            const terms = chinese('ul', 'terms');
            for (const term of item.content) terms.append(element('li', '', term));
            row.append(terms, chinese('p', 'outcome', item.impact));
        } else if (section === 'leaders') {
            row.append(chinese('p', 'record-role', item.role), chinese('p', '', item.note));
        } else {
            row.append(chinese('p', 'record-role', item.parties ?? item.leader),
                chinese('p', 'outcome', item.result), chinese('p', '', item.description));
        }
        return row;
    }

    function periodPanel(period, index, figureName) {
        const panel = element('div', 'period-panel');
        const heading = element('header', 'period-intro');
        heading.append(chinese('h2', '', period.period), chinese('p', '', period.overview));
        const columns = element('div', 'period-columns');
        const topics = element('div');
        const list = element('div', 'topic-tabs');
        list.setAttribute('role', 'tablist');
        list.setAttribute('aria-label', 'Topics');
        const content = element('div');
        const entries = [];
        for (const [key, label] of [
            ['wars', 'Wars'], ['treaties', 'Treaties'],
            ['uprisings', 'Uprisings'], ['leaders', 'Leaders']
        ]) {
            const items = period[key];
            if (!items?.length) continue;
            const tab = button('topic-tab', label);
            tab.append(element('span', '', items.length));
            const group = element('div');
            const rows = element('ul', 'records');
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
            const events = element('section', 'key-events');
            events.id = `events-${index}`;
            const title = element('h3', '', 'Key Events');
            title.append(element('span', '', period.key_events.length));
            const sequence = chinese('ol', 'event-line');
            for (const item of period.key_events) {
                const li = element('li');
                li.append(element('span', 'event-date', item.date), element('h4', '', item.event),
                    element('p', '', item.description));
                sequence.append(li);
            }
            events.append(title, sequence);
            columns.append(events);
            if (entries.length) {
                const jump = element('a', 'event-jump', 'Key Events ↓');
                jump.href = '#' + events.id;
                heading.append(jump);
            }
        }
        panel.append(heading, columns);
        return panel;
    }

    function renderPeriods(periods, figureName) {
        const entries = periods.map((period, index) => {
            const tab = button('period-tab');
            tab.append(chinese('span', 'period-years', period.period_years),
                chinese('span', 'period-label', period.period));
            if (period.overlaps) {
                tab.classList.add('overlap');
                tab.setAttribute('aria-describedby', 'timeline-note');
            }
            return {tab, panel: periodPanel(period, index, figureName)};
        });
        tabs(byId('period-tabs'), byId('period-panels'), 'period', entries);
    }

    function portrait(person, expanded) {
        const frame = element('span', 'portrait');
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
        const bio = chinese(tag, 'biography');
        const head = element(tag, 'person-head');
        const info = element(tag, 'person-info');
        const name = element(expanded ? 'h2' : 'strong', 'person-name', person.name);
        if (expanded) {
            name.id = 'profile-name';
            name.tabIndex = -1;
        }
        // The supplied file uses null death dates for living people.
        const living = person.alive ?? (person.death === null);
        const dates = element('span', 'lifespan',
            person.death == null ? person.birth : `${person.birth}–${person.death}`);
        if (living) dates.append(element('span', 'living', '健在 / Living'));
        info.append(name, dates, element('span', 'occupation', person.role ?? person.title));
        head.append(portrait(person, expanded), info);
        bio.append(head, element('span', 'classification', person.category ?? person.field));
        if (person.honors?.length) {
            const honors = element('span', 'honors');
            for (const honor of person.honors) honors.append(element('span', 'honor', honor));
            bio.append(honors);
        }
        bio.append(element('span', 'bio-note', person.note ?? person.contribution));
        if (person.famous_quote) bio.append(element('span', 'quotation', person.famous_quote));
        return bio;
    }

    function profiles(figures, network) {
        const lookup = new Map(figures.map(person => [person.name, person]));
        const dialog = byId('profile');
        const content = byId('profile-content');
        const back = byId('profile-back');
        const trail = [];

        function figureName(name) {
            const match = lookup.get(name);
            if (!match) return element('span', '', name);
            const link = button('figure-link', name);
            link.setAttribute('aria-haspopup', 'dialog');
            link.addEventListener('click', () => open(match));
            return link;
        }

        function show(person) {
            content.replaceChildren(biography(person, true));
            const groups = network.filter(group => group.parties.includes(person.name));
            if (groups.length) {
                const section = element('section', 'relationships');
                section.append(element('h3', '', 'Relationships'));
                for (const group of groups) {
                    const row = chinese('div', 'relation');
                    const names = element('div', 'parties');
                    for (const name of group.parties) {
                        names.append(name === person.name && lookup.has(name) ? element('strong', '', name) : figureName(name));
                    }
                    row.append(element('h4', '', group.relation), names, element('p', '', group.note));
                    section.append(row);
                }
                content.append(section);
            }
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

    function cards(people, grid, open) {
        return people.map(person => {
            const item = element('li');
            const card = button('person-card');
            card.setAttribute('aria-haspopup', 'dialog');
            card.setAttribute('aria-label', person.name);
            card.append(biography(person));
            card.addEventListener('click', () => open(person));
            item.append(card);
            grid.append(item);
            return {item, person};
        });
    }

    function directory(figures, scientists, open) {
        const figureCards = cards(figures, byId('figure-grid'), open);
        const scientistCards = cards(scientists, byId('scientist-grid'), open);
        const search = byId('name-search');
        const picker = byId('category-picker');
        const filters = byId('category-filters');
        const field = byId('field-filter');
        let category = '';

        function update() {
            const query = search.value.trim().toLowerCase();
            function apply(entries, matches) {
                let count = 0;
                for (const {item, person} of entries) {
                    item.hidden = !person.name.toLowerCase().includes(query) || !matches(person);
                    if (!item.hidden) count++;
                }
                return count;
            }
            const figureCount = apply(figureCards, p => !category || p.category === category);
            const scientistCount = apply(scientistCards, p => !field.value || p.field === field.value);
            byId('figure-count').textContent = figureCount;
            byId('scientist-count').textContent = scientistCount;
            byId('no-figures').hidden = figureCount > 0;
            byId('no-scientists').hidden = scientistCount > 0;
            byId('search-status').textContent = `${figureCount} figures, ${scientistCount} scientists`;
            return {figureCount, scientistCount};
        }

        const narrow = matchMedia('(max-width: 640px)');
        picker.open = !narrow.matches;
        for (const value of ['', ...new Set(figures.map(p => p.category))]) {
            const control = button('category-filter', value || 'All');
            if (value) control.lang = 'zh';
            control.setAttribute('aria-pressed', value === category);
            control.setAttribute('aria-controls', 'figure-grid');
            control.addEventListener('click', () => {
                category = value;
                for (const other of filters.children) other.setAttribute('aria-pressed', other === control);
                byId('current-category').textContent = value || 'All';
                update();
                if (narrow.matches) {
                    picker.open = false;
                    picker.querySelector('summary').focus({preventScroll: true});
                    byId('figures').scrollIntoView();
                }
            });
            filters.append(control);
        }
        byId('current-category').textContent = 'All';
        for (const value of new Set(scientists.map(p => p.field))) field.add(new Option(value, value));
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
        update();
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
        byId('history-title').textContent = data.title;
        byId('history-scope').textContent = data.scope;
        byId('reference-date').textContent = data.reference_date;
        byId('timeline-note').textContent = data.timeline_note;
        byId('territory-note').textContent = data.territory_note;
        byId('alive-rule').textContent = data.alive_rule;
        for (const note of Object.values(data.image_notes)) byId('image-notes').append(element('p', '', note));
        const {open, figureName} = profiles(data.figures, data.relationship_network);
        renderPeriods(data.periods, figureName);
        directory(data.figures, data.scientists, open);
        byId('reader').hidden = false;
        // The initial URL and browser history can both point to a hidden period.
        window.addEventListener('hashchange', followSectionLink);
        followSectionLink();
    }

    async function start() {
        byId('loading').hidden = false;
        try {
            const response = await fetch('data/modern_history.json');
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            byId('loading').hidden = true;
            render(data);
        } catch (error) {
            byId('loading').hidden = true;
            byId('load-error').hidden = false;
            console.error('Unable to display modern_history.json', error);
        }
    }
    start();
})();
