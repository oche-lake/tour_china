importScripts('./offline-assets.js');

const scope = self.registration.scope;
const prefix = 'roots-routes:' + scope + ':';
const name = prefix + version;
const absolute = path => new URL(path, scope).href;
const assets = new Map(files.map((file, index) => [absolute(file), integrity[index]]));
const marker = absolute('offline-ready');
const supportsGzip = 'DecompressionStream' in self;
const offlineFiles = files.filter(file => supportsGzip
    ? !['js/regions.js', 'js/subdivisions.js'].includes(file)
    : file !== 'data/map.json.gz');
const core = files.filter(file => /\.(html|css|js|webmanifest)$/.test(file) &&
    !['js/regions.js', 'js/subdivisions.js'].includes(file));

// Check actual cached bytes, including saves made before we published per-file hashes.
async function matches(response, expected) {
    if (!response || response.status !== 200) return false;
    const bytes = await response.clone().arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const value = 'sha256-' + btoa(String.fromCharCode(...hash));
    return expected.split(' ').includes(value);
}

async function populate(cache, source, full) {
    const missing = [];
    for (const file of full ? offlineFiles : core) {
        const url = absolute(file);
        const expected = assets.get(url);
        const hit = await source?.match(url);
        if (await matches(hit, expected)) {
            if (source !== cache) await cache.put(url, hit);
        } else {
            missing.push(new Request(url, {cache:'reload', integrity:expected}));
        }
    }
    // addAll verifies the requested hashes and commits the downloads as one batch.
    if (missing.length) await cache.addAll(missing);
    if (full) await cache.put(marker, new Response(version));
}

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        let previous, saved = false;
        for (const key of keys.reverse()) {
            if (!key.startsWith(prefix) || key === name) continue;
            const candidate = await caches.open(key);
            previous ??= candidate;
            if (await candidate.match(marker)) {
                previous = candidate;
                saved = true;
                break;
            }
        }
        try {
            await populate(await caches.open(name), previous, saved);
        } catch (error) {
            // Leave the installed worker and its saved copy in place for a retry.
            if (!keys.includes(name)) await caches.delete(name);
            throw error;
        }
        await self.skipWaiting();
    })());
});
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== name).map(key => caches.delete(key)));
        await self.clients.claim();
    })());
});
// Tabs that request the same package at once can share the download.
let saving;
self.addEventListener('message', event => {
    const port = event.ports[0];
    if (!port || !['save', 'status'].includes(event.data)) return;
    event.waitUntil((async () => {
        try {
            const cache = await caches.open(name);
            if (event.data === 'save') {
                saving ??= populate(cache, cache, true).finally(() => { saving = null; });
                await saving;
            }
            const saved = await cache.match(marker);
            port.postMessage(saved ? 'ready' : 'available');
        } catch { port.postMessage('error'); }
    })());
});

// Browsers can request only the header or a byte range when playing offline audio.
async function partial(response, range) {
    const data = await response.arrayBuffer();
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) return new Response(null, {status:416});
    const length = data.byteLength;
    const start = match[1] ? Number(match[1]) : Math.max(length - Number(match[2]), 0);
    const end = match[1] && match[2] ? Math.min(Number(match[2]), length - 1) : length - 1;
    if (start > end) return new Response(null, {status:416, headers:{'Content-Range':'bytes */' + length}});
    return new Response(data.slice(start, end + 1), {status:206, headers:{
        'Content-Type':'audio/wav', 'Accept-Ranges':'bytes', 'Content-Length':end - start + 1,
        'Content-Range':'bytes ' + start + '-' + end + '/' + length
    }});
}
self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
    const url = new URL(request.url);
    url.search = url.hash = '';
    const key = url.href === scope ? absolute('index.html') : url.href;
    if (!assets.has(key)) return;
    event.respondWith((async () => {
        const cache = await caches.open(name);
        const hit = await cache.match(key);
        if (hit) {
            const range = request.headers.get('Range');
            return range && key.endsWith('.wav') ? partial(hit, range) : hit;
        }
        const result = await fetch(request);
        if (result.status === 200) {
            try { await cache.put(key, result.clone()); } catch { /* A full cache should not prevent reading. */ }
        }
        return result;
    })());
});
