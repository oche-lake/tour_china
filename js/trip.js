// Only stable place IDs are saved. Addresses always come from the latest guide.
const trip = (() => {
    const places = new Map(cities.flatMap(city => city.places.map(place => [place.id, { ...place, city }])));
    const picker = get('current-day');
    const key = 'roots.trip.v1';
    let storageFailed = false;
    let status;
    let days = [[]], current = 0;
    function readTrip() {
        // Once a write fails, the in-memory plan may be newer than storage.
        if (storageFailed) return;
        try {
            const stored = JSON.parse(localStorage.getItem(key));
            if (Array.isArray(stored?.days) && stored.days.length && stored.days.every(Array.isArray)) {
                days = stored.days.map(day => [...new Set(day.filter(id => places.has(id)))]);
                current = Number.isInteger(stored.current) && days[stored.current] ? stored.current : 0;
            } else {
                days = [[]];
                current = 0;
            }
        } catch { storageFailed = true; }
    }

    function dayOptions(select, value) {
        select.replaceChildren(...days.map((day, index) => new Option(RR.t('travel.day', {day: index + 1}), index)));
        select.value = value;
    }
    function updateButtons() {
        document.querySelectorAll('.save').forEach(button => {
            const saved = days[current].includes(button.dataset.place);
            setLabel(button, RR.t(saved ? 'travel.saved' : 'travel.save', {day: current + 1}));
            if (saved && button.matches(':focus-visible')) button.closest('.stop').querySelector('.driver').focus();
            button.disabled = saved;
        });
        const count = days.flat().length;
        setLabel(get('saved-count'), RR.t('travel.trip') + ' (' + count + ')');
    }
    function refresh() {
        // A displayed route must never keep stale numbers after edits.
        document.dispatchEvent(new Event('tripchange'));
        render();
    }
    window.addEventListener('storage', event => {
        if (storageFailed || (event.key !== key && event.key !== null)) return;
        if (event.storageArea && event.storageArea !== localStorage) return;
        readTrip();
        status = null;
        refresh();
    });
    function change(edit) {
        const selected = current, count = days.length;
        function apply() {
            readTrip();
            // Days have no IDs. After a deletion an old index may refer to a different day.
            const day = days.length < count ? undefined : days[selected];
            // A stale or invalid edit returns nothing. Refresh without writing it back.
            const result = edit(day, selected);
            status = result?.keyName ? result : null;
            if (result && !storageFailed) {
                try { localStorage.setItem(key, JSON.stringify({days, current})); }
                catch { storageFailed = true; }
            }
            refresh();
            return result;
        }
        // Serialize simultaneous read-modify-write operations where Web Locks are available.
        if (!storageFailed && window.navigator?.locks) return window.navigator.locks.request(key, apply);
        return apply();
    }
    function save(id) {
        change((day, selected) => {
            if (!day || day.includes(id) || !places.has(id)) return;
            day.push(id);
            return {keyName: 'travel.savedStatus', place: places.get(id), values: {day: selected + 1}};
        });
    }
    function render() {
        const day = days[current];
        const list = get('itinerary');
        const focused = document.activeElement.matches(':focus-visible') ? document.activeElement : null;
        const item = focused?.closest('#itinerary li');
        const position = item && [...list.children].indexOf(item);
        setLabel(get('trip-storage'), RR.t(storageFailed ? 'travel.warning' : 'travel.notice'));
        setLabel(get('trip-status'), status ? RR.t(status.keyName, {
            name: status.place ? travelName(status.place) : '', ...status.values
        }) : '');
        dayOptions(picker, current);
        get('trip-empty').hidden = !!day.length;
        get('show-route').disabled = !day.length;
        get('add-stops').hidden = !day.length;
        get('remove-day').hidden = day.length > 0 || days.length === 1;
        list.replaceChildren();
        day.forEach((id, index) => {
            const place = places.get(id);
            const row = document.createElement('li');
            row.dataset.place = id;
            const title = document.createElement('a');
            title.className = 'text-link';
            title.append(RR.pair(place.name + ' · ' + place.locality + ' ↗', place.zh + ' · ' + place.localityZh + ' ↗'));
            title.href = amapLink(place);
            title.target = '_blank';
            title.rel = 'noopener noreferrer';
            row.append(title);
            const controls = document.createElement('div');
            row.append(controls);
            function button(label, action, disabled = false) {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'action';
                b.disabled = disabled;
                setLabel(b, RR.t(label));
                b.setAttribute('aria-label', b.textContent + ' · ' + travelName(place));
                if (label === 'travel.driver') b.setAttribute('aria-haspopup', 'dialog');
                b.onclick = action;
                controls.append(b);
            }
            function editPlace(edit) {
                return change((latest, selected) => {
                    if (!latest || current !== selected) return;
                    const position = latest.indexOf(id);
                    if (position !== -1) return edit(latest, position);
                });
            }
            async function reorder(offset) {
                const keyboard = document.activeElement.matches(':focus-visible');
                const result = await editPlace((latest, position) => {
                    const next = position + offset;
                    if (next < 0 || next >= latest.length) return;
                    [latest[position], latest[next]] = [latest[next], latest[position]];
                    return {keyName: 'travel.reorder', place, values: {index: next + 1}};
                });
                if (!result || keyboard) return;
                const moved = get('itinerary').children[result.values.index - 1];
                moved?.querySelector('button').focus({preventScroll:true});
            }
            button('travel.driver', () => showDriver(place));
            button('travel.earlier', () => reorder(-1), index === 0);
            button('travel.later', () => reorder(1), index === day.length - 1);
            const move = document.createElement('select');
            move.setAttribute('aria-label', RR.t('travel.move', {name: travelName(place)}));
            dayOptions(move, current);
            move.hidden = days.length === 1;
            move.onchange = () => {
                const destination = Number.parseInt(move.value, 10);
                editPlace((latest, position) => {
                    const target = days[destination];
                    if (!target || target === latest) return;
                    if (!target.includes(id)) target.push(id);
                    latest.splice(position, 1);
                    return {keyName: 'travel.moved', place, values: {day: destination + 1}};
                });
            };
            controls.append(move);
            button('travel.remove', () => editPlace((latest, position) => {
                latest.splice(position, 1);
                return {keyName: 'travel.removed', place};
            }));
            list.append(row);
        });
        updateButtons();
        // Retain keyboard focus across row replacement, including updates from other tabs.
        if (item) {
            const moved = list.children[day.indexOf(item.dataset.place)];
            const controls = 'a, button, select';
            const action = [...item.querySelectorAll(controls)].indexOf(focused);
            const target = moved?.querySelectorAll(controls)[action];
            const nearest = moved || list.children[Math.min(position, day.length - 1)];
            if (target && !target.disabled && !target.hidden) target.focus();
            else (nearest?.querySelector('a') || picker).focus();
        } else if (focused?.closest('#trip') && (focused.disabled || focused.closest('[hidden]'))) {
            picker.focus();
        }
    }
    get('trip').hidden = get('trip-link').hidden = false;
    picker.onchange = () => {
        const target = Number.parseInt(picker.value, 10);
        change(day => {
            if (!day || !days[target]) return;
            current = target;
            return {};
        });
    };
    get('remove-day').onclick = () => change((day, selected) => {
        if (!day || current !== selected || day.length || days.length === 1) return;
        days.splice(selected, 1);
        current = Math.max(0, selected - 1);
        return {keyName: 'travel.dayRemoved'};
    });
    get('new-day').onclick = () => change(() => {
        current = days.length;
        days.push([]);
        return {keyName: 'travel.dayAdded', values: {day: current + 1}};
    });
    readTrip();
    render();
    RR.onChange(render);
    return { save, updateButtons, route: () => ({day: current + 1, stops: days[current].map(id => places.get(id))}) };
})();
