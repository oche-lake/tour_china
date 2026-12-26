// The SVG and pins share map coordinates. Keep controls and labels in screen pixels.
function createMap({regions, subdivisions}, syncFilters) {
    const surface = document.querySelector('.map-surface');
    const panel = get('region-panel');
    const toggle = get('toggle-regions');
    const search = get('region-search');
    const compact = matchMedia('(max-width: 850px)');
    const phone = matchMedia('(max-width: 560px)');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const boundaries = get('boundaries');
    const pin = get('attraction-pin');
    const pinLabel = pin.querySelector('span');
    let attraction = null;
    const maxZoom = () => route ? 10000 : 400; // Small areas such as Macau need a much closer view.
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'\s-]/g, '');

    // Albers equal-area, 25° and 47° standard parallels, centered at 105°E, 36°N.
    function projectCity({ lon, lat }) {
        const rad = Math.PI / 180;
        const n = (Math.sin(25 * rad) + Math.sin(47 * rad)) / 2;
        const c = Math.cos(25 * rad) ** 2 + 2 * n * Math.sin(25 * rad);
        const radius = angle => Math.sqrt(c - 2 * n * Math.sin(angle * rad)) / n;
        const theta = n * (lon - 105) * rad;
        return {
            x: 120000 + 240000 * radius(lat) * Math.sin(theta),
            y: 88000 + 240000 * (radius(lat) * Math.cos(theta) - radius(36))
        };
    }

    function button(parent, text, handler) {
        const el = document.createElement('button');
        el.type = 'button';
        el.textContent = text;
        el.addEventListener('click', handler);
        parent.append(el);
        return el;
    }

    const backdrop = surface.querySelector('image');
    backdrop.setAttribute('href', backdrop.dataset.src);
    document.querySelector('.map-layout').hidden = false;
    document.querySelector('.map-load').hidden = true;

    const areas = regions.map(region => {
        const { name, zh, d } = region;
        const guides = cities.filter(item => item.region === name);
        const city = guides[0];
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        path.setAttribute('data-region', name);
        const title = document.createElementNS(path.namespaceURI, 'title');
        title.textContent = RR.pick(name, zh);
        path.append(title);
        boundaries.append(path);

        const label = document.createElement('span');
        setLabel(label, RR.pick(name, zh));
        get('region-labels').append(label);
        const row = button(get('region-list'), '', () => selectArea(area));
        row.append(RR.pair(name, zh));
        row.setAttribute('aria-pressed', 'false');
        // The same action is available on the native button, even for tiny or offscreen shapes.
        row.addEventListener('focus', () => path.classList.toggle('key-focus', row.matches(':focus-visible')));
        row.addEventListener('blur', () => path.classList.remove('key-focus'));
        const terms = [name, zh].map(normalize);
        if (name === 'Macau') terms.push('macao');
        const index = [
            { terms, guide: city },
            ...guides.map(guide => ({ guide, terms: [guide.name, guide.zh].map(normalize) })),
            ...guides.flatMap(guide => guide.places.map(place => ({
                guide, place, terms: [place.name, place.zh, place.locality, place.localityZh].map(normalize)
            })))
        ];
        const area = { ...region, path, title, row, label, city, guides, index, box: path.getBBox() };
        path.addEventListener('click', () => selectArea(area));
        return area;
    });

    const destinations = cities.map(city => {
        const area = areas.find(item => item.name === city.region);
        const pin = button(document.querySelector('.city-map'), '', () => selectArea(area, city));
        pin.setAttribute('aria-pressed', 'false');
        const label = document.createElement('span');
        pin.append(label);
        return { ...projectCity(city), pin, label, city };
    });
    const extent = boundaries.getBBox();
    const overview = { x: extent.x + extent.width / 2, y: extent.y + extent.height / 2, zoom: 1 };
    let view = overview;
    let active = null;
    let localNames = [];
    let route = null;
    let autoFit = true;
    let width, height, baseScale, animation;

    function fit(area) {
        if (!area) return overview;
        const b = area.box;
        const scale = Math.min((width - 68) / b.width, (height - 76) / b.height);
        const zoom = clamp(scale / baseScale, 1, maxZoom());
        // Center on the actual stop, including excursions far from the guide city.
        if (attraction && area === active) return { x: attraction.x, y: attraction.y, zoom: Math.max(zoom, 10) };
        return { x: b.x + b.width / 2, y: b.y + b.height / 2, zoom };
    }

    function position(element, x, y) {
        element.style.left = x + 'px';
        element.style.top = y + 'px';
    }

    // Reserve space for the pins first, then reveal region names as room opens up.
    function drawLabels(scale) {
        const toX = item => (item.x - view.x) * scale + width / 2;
        const toY = item => (item.y - view.y) * scale + height / 2;
        const taken = phone.matches
            ? [{ x: 0, y: height - 55, right: 100, bottom: height }]
            : [{ x: width - 64, y: 0, right: width, bottom: 108 }];
        function fits(x, y, w, h) {
            return x > 3 && x + w < width - 3 && y > 3 && y + h < height - 3 &&
                !taken.some(r => x < r.right && x + w > r.x && y < r.bottom && y + h > r.y);
        }
        // Reserve the exact location before the nearby city pins can be staggered.
        pin.hidden = !attraction;
        if (attraction) {
            const x = toX(attraction), y = toY(attraction);
            pin.hidden = x < 0 || y < 0 || x > width || y > height;
            if (!pin.hidden) {
                position(pin, x, y);
                taken.push({ x:x-16, y:y-32, right:x+16, bottom:y+4 });
                const w = attraction.width, h = attraction.height;
                const left = clamp(x - w / 2, 5, width - w - 5);
                const top = [y + 6, y - 36 - h].find(t => fits(left, t, w, h));
                pinLabel.hidden = top === undefined;
                if (!pinLabel.hidden) {
                    position(pinLabel, left - x + 16, top - y + 27);
                    taken.push({ x:left, y:top, right:left+w, bottom:top+h });
                }
            }
        }
        // Stop numbers stay readable even when the day spans several cities.
        if (route) {
            for (const point of route.points) {
                const x = toX(point), y = toY(point);
                point.marker.hidden = x < 0 || y < 0 || x > width || y > height;
                if (point.marker.hidden) continue;
                const offset = [0, -31, 31, -62, 62, -93, 93].find(d => fits(x-15, y+d-15, 30, 30)) || 0;
                point.screen = { x, y: y + offset };
                position(point.marker, x, y + offset);
                taken.push({ x:x-15, y:y+offset-15, right:x+15, bottom:y+offset+15 });
            }
            for (const point of route.points) {
                if (point.marker.hidden) continue;
                const {x, y} = point.screen;
                const w = point.labelWidth;
                const centered = clamp(x - w / 2, 6, width - w - 6);
                const slots = [[centered, y + 18], [centered, y - 46], [x + 19, y - 14], [x - 19 - w, y - 14]];
                const slot = slots.find(([a, b]) => fits(a, b, w, 28));
                point.label.hidden = !slot;
                if (!slot) continue;
                const [a, b] = slot;
                position(point.label, a - x + 12, b - y + 12);
                taken.push({ x:a, y:b, right:a+w, bottom:b+28 });
            }
        }
        const radius = view.zoom < 2 ? 8 : 11;
        surface.classList.toggle('small-pins', radius === 8);
        for (const item of destinations) {
            const x = toX(item), y = toY(item);
            item.pin.hidden = !!route || x < 0 || x > width || y < 0 || y > height;
            if (item.pin.hidden) continue;
            // Stagger tightly grouped pins only enough to keep their hit targets separate.
            const offsets = [[0,0], [-14,0], [14,0], [0,14], [0,-14], [17,11], [-17,-11],
                [0,24], [0,-24], [24,0], [-24,0], [21,-18], [-21,18]];
            const offset = offsets.find(([a,b]) => fits(x+a-radius,y+b-radius*2,radius*2,radius*2));
            if (!offset && attraction) {
                item.pin.hidden = true;
                continue;
            }
            const [dx,dy] = offset || offsets[0];
            item.screen = {x: x+dx, y: y+dy};
            position(item.pin, x+dx, y+dy);
            taken.push({ x:x+dx-radius, y:y+dy-radius*2, right:x+dx+radius, bottom:y+dy });
        }
        for (const item of destinations) {
            if (item.pin.hidden) continue;
            const {x, y} = item.screen, w = item.labelWidth;
            const sides = [[x + 14, y - 24], [x - w - 14, y - 24]];
            if (item.city.name === 'Chengdu' || item.city.name === 'Xi’an') sides.reverse();
            const choices = [...sides, [x - w - 14, y - 34], [x - w / 2, y + 2], [x - w / 2, y - 52]];
            const slot = choices.find(([a, b]) => fits(a, b, w, 23));
            item.label.hidden = !slot;
            if (!slot) continue;
            const [a, b] = slot;
            position(item.label, a - x + 16, b - y + 27);
            taken.push({ x: a, y: b, right: a + w, bottom: b + 23 });
        }
        // Labels for the selected area's cities take priority over nearby provinces.
        for (const place of localNames) {
            const x = toX(place), y = toY(place), w = place.labelWidth;
            const left = x - w / 2, top = y - 10;
            place.label.hidden = !fits(left, top, w, 20);
            if (!place.label.hidden) {
                position(place.label, x, y);
                taken.push({ x: left, y: top, right: left + w, bottom: top + 20 });
            }
        }
        for (const area of areas) {
            const x = toX(area), y = toY(area), w = area.labelWidth;
            const left = x - w / 2, top = y - 10;
            const show = area !== active && area.name !== area.city?.name && area.box.width * scale > w * .86 &&
                area.box.height * scale > 22 && fits(left, top, w, 20);
            area.label.hidden = !show;
            if (show) {
                position(area.label, x, y);
                taken.push({ x: left, y: top, right: left + w, bottom: top + 20 });
            }
        }
    }

    function render(next) {
        const scale = next.zoom * baseScale;
        // Limit the center so dragging cannot leave the map behind.
        view = {
            x: clamp(next.x, extent.x, extent.x + extent.width),
            y: clamp(next.y, extent.y, extent.y + extent.height),
            zoom: next.zoom
        };
        const dx = width / 2 - view.x * scale, dy = height / 2 - view.y * scale;
        get('map-world').setAttribute('transform', 'translate(' + dx + ' ' + dy + ') scale(' + scale + ')');
        get('zoom-level').textContent = route && view.zoom > 50 ? RR.t('travel.order') : Number(view.zoom.toFixed(1)) + '×';
        const focused = document.activeElement;
        const keyboard = focused.matches('.map-frame :is(button, a):focus-visible');
        get('zoom-in').disabled = view.zoom >= maxZoom();
        get('zoom-out').disabled = view.zoom <= 1;
        drawLabels(scale);
        // Zoom can disable its own button or move the focused pin outside the map.
        if (keyboard && (focused.hidden || focused.disabled)) surface.focus();
    }

    function resize() {
        cancelAnimationFrame(animation);
        width = surface.clientWidth;
        height = surface.clientHeight;
        baseScale = Math.min((width - 40) / extent.width, (height - 54) / extent.height);
        const items = [...areas, ...destinations, ...localNames];
        for (const item of items) {
            if (item.pin) item.pin.hidden = false;
            item.label.hidden = false;
        }
        for (const item of items) item.labelWidth = item.label.offsetWidth + 3;
        measurePin();
        render(autoFit ? fit(route || active) : view);
    }

    function flyTo(target) {
        cancelAnimationFrame(animation);
        autoFit = true;
        if (reducedMotion.matches || document.hidden) return render(target);
        const start = performance.now(), from = view;
        function frame(now) {
            const t = clamp((now - start) / 380, 0, 1);
            const fraction = t * t * (3 - 2 * t);
            const mix = (a, b) => a + (b - a) * fraction;
            // Interpolate viewport size rather than scale for long jumps.
            render(t === 1 ? target : {
                x: mix(from.x, target.x), y: mix(from.y, target.y),
                zoom: 1 / mix(1 / from.zoom, 1 / target.zoom)
            });
            if (t < 1) animation = requestAnimationFrame(frame);
        }
        animation = requestAnimationFrame(frame);
    }

    function setPanel(open) {
        if (!open && panel.contains(document.activeElement)) {
            toggle.focus({ preventScroll: !document.activeElement.matches(':focus-visible') });
        }
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        document.querySelector('.map-frame').inert = compact.matches && open;
        if (open && active) revealRow(active);
    }
    function revealRow(area) {
        const list = get('region-list');
        const row = area.row.getBoundingClientRect(), box = list.getBoundingClientRect();
        if (row.top < box.top || row.bottom > box.bottom) list.scrollTop += row.top - box.top - box.height / 2 + row.height / 2;
    }
    function filter() {
        const query = normalize(search.value);
        for (const area of areas) {
            area.exact = area.index.find(item => item.terms.includes(query));
            area.match = area.exact || area.index.find(item => item.terms.some(term => term.includes(query)));
            area.row.hidden = !area.match;
        }
        get('no-regions').hidden = areas.some(area => !area.row.hidden);
        get('region-list').scrollTop = 0;
    }
    // Only the shared borders are drawn. Clip them to the outer coastline and
    // keep the overlay transparent to input so the original map stays draggable.
    function setDivisions(area) {
        const detail = area && subdivisions[area.name];
        surface.classList.toggle('map-transition', !document.hidden);
        surface.classList.toggle('has-detail', Boolean(detail));
        get('region-mask').firstElementChild.setAttribute('d', area?.d || '');
        get('local-borders').setAttribute('d', detail?.lines || '');
        for (const place of localNames) place.label.remove();
        localNames = [];
        if (!detail) return;
        for (const [x, y, name, zh] of detail.places) {
            if (area.guides.some(guide => guide.name === name)) continue;
            const label = document.createElement('span');
            label.className = 'local-name';
            setLabel(label, RR.pick(name, zh));
            get('region-labels').append(label);
            localNames.push({ x, y, name, zh, label });
        }
        for (const place of localNames) place.labelWidth = place.label.offsetWidth + 5;
    }

    function measurePin() {
        if (!attraction) return;
        pin.hidden = pinLabel.hidden = false;
        pinLabel.style.maxWidth = Math.min(280, width - 18) + 'px';
        attraction.width = pinLabel.offsetWidth;
        attraction.height = pinLabel.offsetHeight;
    }

    function guideLabels(city, match) {
        const link = match ? RR.t('travel.see', {name: travelName(match)}) :
            active ? RR.t('travel.exploreCity', {name: travelName(city)}) : RR.t('travel.browse');
        setLabel(get('read-guide'), link);
        setLabel(get('region-name'), active ? travelName(active) : RR.t('travel.all'));
        if (match) {
            setLabel(pinLabel, travelName(match));
            pin.setAttribute('aria-label', link);
            measurePin();
        }
    }

    function routeLabels() {
        const {day, stops, points, singleCity} = route;
        const heading = RR.t('travel.day', {day}) + ' · ';
        const city = stops[0].city;
        setLabel(get('region-name'), heading + (singleCity ? RR.pick(city.region, city.regionZh) : RR.t('travel.overview')));
        setLabel(get('route-key').querySelector('strong'), heading +
            stops.map((place, i) => (i + 1) + '. ' + travelName(place)).join(' → '));
        points.forEach((point, i) => {
            point.marker.title = travelName(stops[i]);
            setLabel(point.label, point.marker.title);
            point.marker.hidden = point.label.hidden = false;
        });
        for (const point of points) point.labelWidth = point.label.offsetWidth;
    }

    // Re-measure captions in place so switching languages keeps the current view,
    // filter result, selected stop and any route the visitor is exploring.
    function mapLanguage() {
        for (const area of areas) {
            area.title.textContent = travelName(area);
            setLabel(area.label, travelName(area));
        }
        for (const item of destinations) {
            const name = travelName(item.city);
            setLabel(item.label, name);
            item.pin.setAttribute('aria-label', RR.t('travel.cityGuide', {name}));
        }
        for (const item of localNames) setLabel(item.label, travelName(item));
        if (route) routeLabels();
        else guideLabels(selected, selectedStop);
        resize();
    }

    function focusRegion(area, city = area ? area.city : cities[0], match) {
        active = area;
        attraction = match ? projectCity(match) : null;
        pin.hidden = !match;
        syncFilters(area?.name, match);
        setDivisions(area);
        for (const item of areas) {
            item.path.classList.toggle('selected', item === area);
            item.row.setAttribute('aria-pressed', String(item === area));
        }
        if (area && !panel.hidden) revealRow(area);
        get('read-guide').href = match ? '#stops' : '#guides';
        guideLabels(city, match);
        for (const item of destinations) {
            item.pin.setAttribute('aria-pressed', String(!match && item.city === city));
        }
        showGuide(city, match);
    }
    function clearRoute() {
        if (!route) return;
        route.line.remove();
        surface.classList.remove('routing');
        get('read-guide').parentElement.hidden = false;
        for (const point of route.points) point.marker.remove();
        route = null;
        get('route-key').hidden = true;
    }
    function showRoute({day, stops}) {
        if (!stops.length) return;
        clearRoute();
        if (compact.matches) setPanel(false);
        const city = stops[0].city;
        const singleCity = stops.every(place => place.city === city);
        focusRegion(singleCity ? areas.find(area => area.name === city.region) : null, city);
        const points = stops.map((place, index) => {
            const marker = document.createElement('span');
            marker.className = 'route-number';
            marker.textContent = index + 1;
            marker.setAttribute('aria-hidden', 'true');
            const label = document.createElement('span');
            marker.append(label);
            surface.append(marker);
            return { ...projectCity(place), marker, label };
        });
        const line = document.createElementNS(boundaries.namespaceURI, 'polyline');
        line.id = 'route-line';
        line.setAttribute('points', points.map(p => p.x + ',' + p.y).join(' '));
        get('map-world').append(line);
        const box = line.getBBox();
        // Pad a single point or closely spaced stops to keep some city context.
        const padding = Math.max(points.length === 1 ? 90 : 6, Math.max(box.width, box.height) * .2);
        box.x -= padding;
        box.y -= padding;
        box.width += 2 * padding;
        box.height += 2 * padding;
        route = { points, line, box, stops, day, singleCity };
        surface.classList.add('routing');
        get('read-guide').parentElement.hidden = true;
        get('route-key').hidden = false;
        routeLabels();
        flyTo(fit(route));
    }
    document.addEventListener('tripchange', () => {
        if (route) selectArea(active);
    });
    function selectArea(area, city, place) {
        clearRoute();
        const match = !city && search.value ? area?.match : null;
        if (compact.matches) setPanel(false);
        if (!area || search.value) {
            search.value = '';
            filter();
        }
        focusRegion(area, city || match?.guide, place || match?.place);
        flyTo(fit(area));
    }
    toggle.addEventListener('click', () => setPanel(panel.hidden));
    search.addEventListener('input', filter);
    search.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || event.isComposing) return;
        // An exact query like “Mount Hua” should win over “Mount Huangshan”.
        const match = areas.find(item => item.exact) || areas.find(item => !item.row.hidden);
        if (match) {
            // Closing the mobile panel returns focus to its toggle. Don't also click it.
            event.preventDefault();
            selectArea(match);
        }
    });
    get('map').addEventListener('keydown', event => {
        if (event.key === 'Escape' && !panel.hidden) {
            setPanel(false);
            toggle.focus();
        }
    });
    compact.addEventListener('change', () => setPanel(!compact.matches));
    get('reset-map').addEventListener('click', () => selectArea(null));

    // Keep the point under the cursor or midpoint of a pinch fixed during zoom.
    function move(factor, anchorX = width / 2, anchorY = height / 2, dx = 0, dy = 0) {
        cancelAnimationFrame(animation);
        autoFit = false;
        const zoom = clamp(view.zoom * factor, 1, maxZoom());
        const scale = baseScale * zoom;
        const change = 1 / (baseScale * view.zoom) - 1 / scale;
        // Wheel and pinch gestures can zoom directly into a province without a click.
        if (!route && zoom === 1 && active) {
            focusRegion(null);
        } else if (!route && zoom >= 1.5 && factor > 1) {
            // Older SVG implementations require an SVGPoint for isPointInFill.
            const point = boundaries.ownerSVGElement.createSVGPoint();
            point.x = view.x + (anchorX - width / 2) / (baseScale * view.zoom);
            point.y = view.y + (anchorY - height / 2) / (baseScale * view.zoom);
            const area = areas.find(item => item.path.isPointInFill(point));
            if (area && area !== active && zoom >= fit(area).zoom * .4) focusRegion(area);
        }
        render(zoom === 1 && factor < 1 ? overview : {
            x: view.x + (anchorX - width / 2) * change - dx / scale,
            y: view.y + (anchorY - height / 2) * change - dy / scale,
            zoom
        });
    }
    get('zoom-in').addEventListener('click', () => move(1.6));
    get('zoom-out').addEventListener('click', () => move(1 / 1.6));
    surface.addEventListener('wheel', event => {
        if (view.zoom === 1 && event.deltaY > 0 && !event.ctrlKey) return;
        event.preventDefault();
        const r = surface.getBoundingClientRect();
        const delta = event.deltaY * (event.deltaMode ? 16 : 1);
        move(Math.exp(clamp(-delta * (event.ctrlKey ? .01 : .003), -.6, .6)), event.clientX - r.left, event.clientY - r.top);
    }, { passive: false });
    surface.addEventListener('keydown', event => {
        const offsets = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] };
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key in offsets) move(1, width / 2, height / 2, ...offsets[event.key]);
        else if (event.key === '+' || event.key === '=') move(1.6);
        else if (event.key === '-') move(1 / 1.6);
        else if (event.key === 'Home') selectArea(null);
        else return;
        event.preventDefault();
    });

    const pointers = new Map();
    let dragged = false;
    function gesture() {
        const [a, b = a] = pointers.values();
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
    }
    surface.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        if (!pointers.size) dragged = false;
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        event.target.setPointerCapture(event.pointerId);
        if (pointers.size > 1) dragged = true;
    });
    surface.addEventListener('pointermove', event => {
        if (!pointers.has(event.pointerId)) return;
        const before = gesture();
        if (!dragged && Math.hypot(event.clientX - before.x, event.clientY - before.y) < 4) return;
        dragged = true;
        surface.classList.add('dragging');
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        const after = gesture(), r = surface.getBoundingClientRect();
        const factor = before.distance && after.distance ? after.distance / before.distance : 1;
        move(factor, before.x - r.left, before.y - r.top, after.x - before.x, after.y - before.y);
    });
    function release(event) {
        pointers.delete(event.pointerId);
        if (!pointers.size) surface.classList.remove('dragging');
    }
    surface.addEventListener('pointerup', release);
    surface.addEventListener('pointercancel', release);
    surface.addEventListener('lostpointercapture', release);
    surface.addEventListener('click', event => {
        if (dragged && event.detail) event.stopPropagation();
    }, true);

    setPanel(!compact.matches);
    mapLanguage();
    RR.onChange(mapLanguage);
    new ResizeObserver(resize).observe(surface);
    return { showRoute, locate: (city, place) =>
        selectArea(areas.find(area => area.name === city?.region) || null, city, place) };
}

// Keep the geometry off the critical path. File previews can use the original scripts.
async function loadGeometry() {
    if (location.protocol !== 'file:' && 'DecompressionStream' in window) {
        const response = await fetch('../data/map.json.gz');
        if (!response.ok) throw new Error('Map request failed');
        // Some hosts supply Content-Encoding and the browser decodes before fetch resolves.
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return JSON.parse(new TextDecoder().decode(bytes));
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Response(stream).json();
    }
    await Promise.all(['regions', 'subdivisions'].map(name => new Promise((resolve, reject) => {
        if ((name === 'regions' && typeof regions !== 'undefined') ||
            (name === 'subdivisions' && typeof subdivisions !== 'undefined')) return resolve();
        const script = document.createElement('script');
        script.src = '../js/' + name + '.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
    })));
    return { regions, subdivisions };
}

(() => {
    let map, loading;
    const requested = new URLSearchParams(location.search).get('city');
    const initial = cities.find(city => city.id === requested);
    const province = get('filter-province');
    const attraction = get('filter-attraction');
    const guides = [...cities].sort((a, b) => a.region.localeCompare(b.region, 'en'));
    const stops = new Map(guides.flatMap(city => city.places.map(place => [place.id, {city, place}])));

    // The lists use the embedded guide data, even while the map is closed or unavailable.
    function syncFilters(region = '', place) {
        province.value = region;
        attraction.replaceChildren(new Option(RR.t('travel.chooseAttraction'), ''));
        for (const city of guides) {
            if (region && region !== city.region) continue;
            const group = document.createElement('optgroup');
            group.label = RR.pick(city.region, city.regionZh);
            for (const stop of city.places) group.append(new Option(travelName(stop), stop.id));
            attraction.append(group);
        }
        attraction.value = place?.id || '';
    }
    function filterLanguage() {
        const region = province.value;
        province.replaceChildren(new Option(RR.t('travel.all'), ''),
            ...guides.map(city => new Option(RR.pick(city.region, city.regionZh), city.region)));
        syncFilters(region, stops.get(attraction.value)?.place);
        if (!map) setLabel(get('read-guide'), RR.t('travel.browse'));
    }
    filterLanguage();
    if (initial) syncFilters(initial.region);
    RR.onChange(filterLanguage);
    function chooseDestination(city, place) {
        if (map) map.locate(city, place);
        else {
            syncFilters(city?.region, place);
            showGuide(city || cities[0], place);
            if (place || wide.matches) return openMap({jump: false});
        }
    }
    province.onchange = () => chooseDestination(guides.find(city => city.region === province.value));
    attraction.onchange = async () => {
        const stop = stops.get(attraction.value);
        await chooseDestination(stop?.city || selected, stop?.place);
        if (!map || !selectedStop) return;
        // Opening a closed map pushes the controls down. Keep both the centered pin
        // and the picker in view without moving keyboard focus.
        const frame = document.querySelector('.map-frame').getBoundingClientRect();
        const header = document.querySelector('.site-header').getBoundingClientRect();
        if (frame.top + frame.height / 2 - 32 < header.bottom || attraction.getBoundingClientRect().bottom > innerHeight) {
            attraction.scrollIntoView({block: 'end'});
        }
    };
    showGuide(initial || cities[0]);
    get('map-content').hidden = get('map-link').hidden = false;

    const wide = matchMedia('(min-width: 1100px)');
    const explorer = document.querySelector('.explorer');
    const ideas = document.querySelector('.local-ideas');

    // Keep focus visible when the local ideas panel changes at the desktop breakpoint.
    function layout() {
        const focused = explorer.querySelector(':focus-visible');
        ideas.open = !wide.matches;
        if (focused) {
            if (!ideas.open && ideas.contains(focused)) ideas.querySelector('summary').focus();
            else if (focused.getClientRects().length) focused.focus();
            else get('choose-city').focus();
        }
        if (wide.matches && !loading) observer?.observe(get('map'));
        else observer?.disconnect();
    }

    // Only the wide layout displays the map inline. A manual jump should scroll,
    // but arriving at the map while reading should leave the viewport alone.
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
        if (wide.matches && !loading && entries.some(entry => entry.intersectionRatio >= .4)) {
            openMap({jump: false});
        }
    }, {threshold: .4}) : null;
    ideas.addEventListener('toggle', () => {
        if (!wide.matches) return;
        const panel = get('guide-view');
        const summary = ideas.querySelector('summary');
        if (summary.matches(':focus-visible')) {
            const bar = panel.querySelector('.guide-actions');
            panel.scrollTop += summary.getBoundingClientRect().top - bar.getBoundingClientRect().bottom - 8;
            summary.scrollIntoView({block:'nearest'});
        } else panel.scrollTop = ideas.open ? panel.scrollHeight : 0;
    });
    wide.addEventListener('change', layout);
    layout();

    async function openMap({city, plan = false, jump = true} = {}) {
        observer?.disconnect();
        const trigger = document.activeElement;
        const keyboard = (jump || trigger === get('open-map')) && trigger.matches(':focus-visible');
        function focusAfterJump(control) {
            // Wait for any native fragment jump, and don't steal focus if the user tabbed on.
            if (keyboard) requestAnimationFrame(() => {
                if (document.activeElement === trigger || document.activeElement === document.body) control.focus();
            });
        }
        if (jump) get('map').scrollIntoView();
        get('open-map').disabled = true;
        const message = get('map-message');
        message.dataset.i18n = 'travel.loading';
        setLabel(message, RR.t('travel.loading'));
        try {
            if (!loading) loading = loadGeometry().then(data => createMap(data, syncFilters));
            map = await loading;
        } catch (error) {
            console.warn(error);
            loading = null;
            message.dataset.i18n = 'travel.error';
            setLabel(message, RR.t('travel.error'));
            get('open-map').disabled = false;
            focusAfterJump(get('open-map'));
            return;
        }
        // While the geometry was loading the visitor may have changed the filters.
        if (plan) map.showRoute(trip.route());
        else if (city) map.locate(city);
        else if (province.value) map.locate(selected, selectedStop);
        else if (jump) map.locate(null);
        if (jump) get('map').scrollIntoView();
        focusAfterJump(plan ? document.querySelector('.map-surface') : get('toggle-regions'));
    }

    cityPicker.onchange = () => chooseDestination(cities.find(city => city.id === cityPicker.value));
    get('map-link').onclick = get('open-map').onclick = () => openMap();
    get('show-route').onclick = () => openMap({plan: true});
    get('locate-city').onclick = () => openMap({city: selected});
    if (location.hash === '#map') openMap();
})();
