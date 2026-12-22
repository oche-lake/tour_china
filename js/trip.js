// Only stable place IDs are saved. Addresses always come from the latest guide.
const trip = (() => {
    const places = new Map(cities.flatMap(city => city.places.map(place => [place.id, { ...place, city }])));
    const picker = get('current-day');
    const key = 'roots.trip.v1';
    let storageFailed = false;
    let status;
    let days = [[]], current = 0;
    try {
        const stored = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(stored?.days) && stored.days.length && stored.days.every(Array.isArray)) {
            days = stored.days.map(day => [...new Set(day.filter(id => places.has(id)))]);
            if (Number.isInteger(stored.current) && days[stored.current]) current = stored.current;
        }
    } catch { storageFailed = true; }

    function dayOptions(select, value) {
        select.replaceChildren(...days.map((day, index) => new Option(RR.t('travel.day', {day: index + 1}), index)));
        select.value = value;
    }
    function updateButtons() {
        document.querySelectorAll('.save').forEach(button => {
            const saved = days[current].includes(button.dataset.place);
            setLabel(button, RR.t(saved ? 'travel.saved' : 'travel.save', {day: current + 1}));
            button.disabled = saved;
        });
        const count = days.flat().length;
        setLabel(get('saved-count'), RR.t('travel.trip') + ' (' + count + ')');
    }
    function change(keyName, place, values = {}) {
        status = keyName ? {keyName, place, values} : null;
        try { localStorage.setItem(key, JSON.stringify({days, current})); }
        catch { storageFailed = true; }
        // A displayed route must never keep stale numbers after edits.
        document.dispatchEvent(new Event('tripchange'));
        render();
    }
    function save(id) {
        if (days[current].includes(id)) return;
        days[current].push(id);
        change('travel.savedStatus', places.get(id), {day: current + 1});
    }
    function render() {
        const day = days[current];
        setLabel(get('trip-storage'), RR.t(storageFailed ? 'travel.warning' : 'travel.notice'));
        setLabel(get('trip-status'), status ? RR.t(status.keyName, {
            name: status.place ? travelName(status.place) : '', ...status.values
        }) : '');
        dayOptions(picker, current);
        get('trip-empty').hidden = !!day.length;
        get('show-route').disabled = !day.length;
        get('add-stops').hidden = !day.length;
        get('remove-day').hidden = day.length > 0 || days.length === 1;
        get('itinerary').replaceChildren();
        day.forEach((id, index) => {
            const place = places.get(id);
            const row = document.createElement('li');
            const title = document.createElement('a');
            title.className = 'text-link';
            title.append(RR.pair(place.name + ' · ' + place.locality + ' ↗', place.zh + ' · ' + place.localityZh + ' ↗'));
            title.href = amapLink(place);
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
                b.onclick = action;
                controls.append(b);
            }
            function reorder(offset) {
                const next = index + offset;
                [day[index], day[next]] = [day[next], day[index]];
                change('travel.reorder', place, {index: next + 1});
                get('itinerary').children[next].querySelector('button').focus({preventScroll:true});
            }
            button('travel.driver', () => showDriver(place));
            button('travel.earlier', () => reorder(-1), index === 0);
            button('travel.later', () => reorder(1), index === day.length - 1);
            const move = document.createElement('select');
            move.setAttribute('aria-label', RR.t('travel.move', {name: travelName(place)}));
            dayOptions(move, current);
            move.hidden = days.length === 1;
            move.onchange = () => {
                const target = days[move.value];
                if (!target.includes(id)) target.push(id);
                day.splice(index, 1);
                change('travel.moved', place, {day: +move.value + 1});
            };
            controls.append(move);
            button('travel.remove', () => {
                day.splice(index, 1);
                change('travel.removed', place);
            });
            get('itinerary').append(row);
        });
        updateButtons();
    }
    get('trip').hidden = get('trip-link').hidden = false;
    picker.onchange = () => {
        current = +picker.value;
        change('');
    };
    get('remove-day').onclick = () => {
        if (days[current].length || days.length === 1) return;
        days.splice(current, 1);
        current = Math.max(0, current - 1);
        change('travel.dayRemoved');
    };
    get('new-day').onclick = () => {
        current = days.length;
        days.push([]);
        change('travel.dayAdded', null, {day: current + 1});
    };
    render();
    RR.onChange(render);
    return { save, updateButtons, route: () => ({day: current + 1, stops: days[current].map(id => places.get(id))}) };
})();
