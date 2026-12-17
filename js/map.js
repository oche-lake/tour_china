// The SVG and pins share map coordinates. Keep controls and labels in screen pixels.
(() => {
    const get = id => document.getElementById(id);
    const surface = document.querySelector('.map-surface');
    const panel = get('region-panel');
    const toggle = get('toggle-regions');
    const search = get('region-search');
    const compact = matchMedia('(max-width: 850px)');
    const phone = matchMedia('(max-width: 560px)');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const boundaries = get('boundaries');
    const maxZoom = 400; // Small areas such as Macau need a much closer view.
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const normalize = text => text.toLowerCase().replace(/[’'\s-]/g, '');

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

    get('map').hidden = false;
    get('map-link').hidden = false;

    const areas = regions.map(region => {
        const { name, zh, d } = region;
        const city = cities.find(item => item.region === name);
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', d);
        path.setAttribute('data-region', name);
        const title = document.createElementNS(path.namespaceURI, 'title');
        title.textContent = name + ' · ' + zh;
        path.append(title);
        boundaries.append(path);

        const label = document.createElement('span');
        label.textContent = name;
        get('region-labels').append(label);
        const row = button(get('region-list'), name, () => selectArea(area));
        const translation = document.createElement('span');
        translation.lang = 'zh';
        translation.textContent = zh;
        row.append(translation);
        const terms = [name, zh, city?.name, city?.zh].filter(Boolean).map(normalize);
        if (name === 'Macau') terms.push('macao');
        const area = { ...region, path, row, label, city, terms, box: path.getBBox() };
        path.addEventListener('click', () => selectArea(area));
        return area;
    });

    const destinations = cities.map(city => {
        const area = areas.find(item => item.city === city);
        const cardLink = document.querySelector('[data-map-city="' + city.name + '"]');
        if (cardLink) {
            cardLink.hidden = false;
            cardLink.addEventListener('click', () => selectArea(area));
        }
        const pin = button(document.querySelector('.city-map'), '', () => selectArea(area));
        const label = document.createElement('span');
        label.textContent = city.name;
        pin.append(label);
        pin.setAttribute('aria-label', city.name + ' city guide');
        const link = button(document.querySelector('.city-links'), city.name, () => selectArea(area));
        return { ...projectCity(city), pin, label, link, city };
    });
    const extent = boundaries.getBBox();
    const overview = { x: extent.x + extent.width / 2, y: extent.y + extent.height / 2, zoom: 1 };
    let view = overview;
    let active = null;
    let localNames = [];
    let autoFit = true;
    let width, height, baseScale, animation;

    function fit(area) {
        if (!area) return overview;
        const b = area.box;
        const scale = Math.min((width - 68) / b.width, (height - 76) / b.height);
        return { x: b.x + b.width / 2, y: b.y + b.height / 2, zoom: clamp(scale / baseScale, 1, maxZoom) };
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
        for (const item of destinations) {
            const x = toX(item), y = toY(item);
            item.pin.hidden = x < 0 || x > width || y < 0 || y > height;
            if (item.pin.hidden) continue;
            position(item.pin, x, y);
            taken.push({ x: x - 12, y: y - 28, right: x + 12, bottom: y });
        }
        for (const item of destinations) {
            if (item.pin.hidden) continue;
            const x = toX(item), y = toY(item), w = item.labelWidth;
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
        get('zoom-level').textContent = Number(view.zoom.toFixed(1)) + '×';
        get('zoom-in').disabled = view.zoom >= maxZoom;
        get('zoom-out').disabled = view.zoom <= 1;
        drawLabels(scale);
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
        render(autoFit ? fit(active) : view);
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
        if (!open && panel.contains(document.activeElement)) toggle.focus({ preventScroll: true });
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
        for (const area of areas) area.row.hidden = !area.terms.some(term => term.includes(query));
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
        for (const [x, y, name] of detail.places) {
            if (name === area.city?.name) continue;
            const label = document.createElement('span');
            label.className = 'local-name';
            label.textContent = name;
            get('region-labels').append(label);
            localNames.push({ x, y, label });
        }
        for (const place of localNames) place.labelWidth = place.label.offsetWidth + 5;
    }

    function focusRegion(area) {
        active = area;
        setDivisions(area);
        for (const item of areas) {
            item.path.classList.toggle('selected', item === area);
            item.row.setAttribute('aria-pressed', String(item === area));
        }
        if (area && !panel.hidden) revealRow(area);
        get('region-name').textContent = area ? area.name + ' · ' + area.zh : 'All regions';
        const city = area ? area.city : cities[0];
        for (const item of destinations) {
            item.pin.setAttribute('aria-pressed', String(item.city === city));
            item.link.setAttribute('aria-pressed', String(item.city === city));
        }
        showGuide(area, city);
    }
    function selectArea(area) {
        if (compact.matches) setPanel(false);
        if (!area || search.value) {
            search.value = '';
            filter();
        }
        focusRegion(area);
        flyTo(fit(area));
    }
    toggle.addEventListener('click', () => setPanel(panel.hidden));
    search.addEventListener('input', filter);
    search.addEventListener('keydown', event => {
        const match = areas.find(item => !item.row.hidden);
        if (event.key === 'Enter' && match) selectArea(match);
    });
    get('map').addEventListener('keydown', event => {
        if (event.key === 'Escape' && !panel.hidden) {
            setPanel(false);
            toggle.focus({ preventScroll: true });
        }
    });
    compact.addEventListener('change', () => setPanel(!compact.matches));
    get('reset-map').addEventListener('click', () => selectArea(null));

    // Keep the point under the cursor or midpoint of a pinch fixed during zoom.
    function move(factor, anchorX = width / 2, anchorY = height / 2, dx = 0, dy = 0) {
        cancelAnimationFrame(animation);
        autoFit = false;
        const zoom = clamp(view.zoom * factor, 1, maxZoom);
        const scale = baseScale * zoom;
        const change = 1 / (baseScale * view.zoom) - 1 / scale;
        // Wheel and pinch gestures can zoom directly into a province without a click.
        if (zoom === 1 && active) {
            focusRegion(null);
        } else if (zoom >= 1.5 && factor > 1) {
            const point = new DOMPoint(
                view.x + (anchorX - width / 2) / (baseScale * view.zoom),
                view.y + (anchorY - height / 2) / (baseScale * view.zoom)
            );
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
    resize();
    selectArea(null);
    new ResizeObserver(resize).observe(surface);
})();
