// Only stable place IDs are saved. Addresses always come from the latest guide.
const trip = (() => {
    const places = new Map(cities.flatMap(city => city.places.map(place => [place.id, { ...place, city }])));
    const picker = get('current-day');
    const key = 'roots.trip.v1';
    const storageWarning = 'Storage is unavailable. Your plan only lasts on this page.';
    let days = [[]], current = 0;
    try {
        const stored = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(stored?.days) && stored.days.length && stored.days.every(Array.isArray)) {
            days = stored.days.map(day => [...new Set(day.filter(id => places.has(id)))]);
            if (Number.isInteger(stored.current) && days[stored.current]) current = stored.current;
        }
    } catch { get('trip-storage').textContent = storageWarning; }

    function dayOptions(select, value) {
        select.replaceChildren(...days.map((day, index) => new Option('Day ' + (index + 1), index)));
        select.value = value;
    }
    function updateButtons() {
        document.querySelectorAll('.save').forEach(button => {
            const saved = days[current].includes(button.dataset.place);
            button.textContent = (saved ? 'Saved to day ' : 'Save to day ') + (current + 1);
            button.disabled = saved;
        });
        const count = days.flat().length;
        get('saved-count').textContent = 'My trip (' + count + ')';
    }
    function change(message) {
        try { localStorage.setItem(key, JSON.stringify({days, current})); }
        catch { get('trip-storage').textContent = storageWarning; }
        // A displayed route must never keep stale numbers after edits.
        document.dispatchEvent(new Event('tripchange'));
        render();
        get('trip-status').textContent = message;
    }
    function save(id) {
        if (days[current].includes(id)) return;
        days[current].push(id);
        change(places.get(id).name + ' saved to day ' + (current + 1) + '.');
    }
    function render() {
        const day = days[current];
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
            title.textContent = place.name + ' · ' + place.city.name + ' ↗';
            title.href = amapLink(place.city, place);
            row.append(title);
            const controls = document.createElement('div');
            row.append(controls);
            function button(text, action, disabled = false) {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'action';
                b.disabled = disabled;
                b.textContent = text;
                b.setAttribute('aria-label', text + ' · ' + place.name);
                b.onclick = action;
                controls.append(b);
            }
            function reorder(offset) {
                const next = index + offset;
                [day[index], day[next]] = [day[next], day[index]];
                change(place.name + ' moved to stop ' + (next + 1) + '.');
                get('itinerary').children[next].querySelector('button').focus({preventScroll:true});
            }
            button('Show driver', () => showDriver(place));
            button('Earlier', () => reorder(-1), index === 0);
            button('Later', () => reorder(1), index === day.length - 1);
            const move = document.createElement('select');
            move.setAttribute('aria-label', 'Move ' + place.name + ' to day');
            dayOptions(move, current);
            move.hidden = days.length === 1;
            move.onchange = () => {
                const target = days[move.value];
                if (!target.includes(id)) target.push(id);
                day.splice(index, 1);
                change(place.name + ' moved to day ' + (+move.value + 1) + '.');
            };
            controls.append(move);
            button('Remove', () => {
                day.splice(index, 1);
                change(place.name + ' removed.');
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
        change('Empty day removed.');
    };
    get('new-day').onclick = () => {
        current = days.length;
        days.push([]);
        change('Day ' + (current + 1) + ' added. Save stops from the city guides.');
    };
    render();
    return { save, updateButtons, route: () => ({day: current + 1, stops: days[current].map(id => places.get(id))}) };
})();
