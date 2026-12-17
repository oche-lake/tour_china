importScripts('./offline-assets.js');

const scope = self.registration.scope;
const prefix = 'roots-routes:' + scope + ':';
const name = prefix + version;
const absolute = path => new URL(path, scope).href;
const assets = new Set(files.map(absolute));
const marker = absolute('offline-ready');
const supportsGzip = 'DecompressionStream' in self;
const offlineFiles = files.filter(file => supportsGzip
    ? !['js/regions.js', 'js/subdivisions.js'].includes(file)
    : file !== 'data/map.json.gz');

async function saveAll() {
    const cache = await caches.open(name);
    // addAll commits as a batch. Never claim success for a partial download.
    await cache.addAll(offlineFiles.map(file => new Request(absolute(file), {cache:'reload'})));
    await cache.put(marker, new Response(version));
}

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        const old = keys.filter(key => key.startsWith(prefix) && key !== name);
        const previous = await Promise.all(old.map(key => caches.match(marker, {cacheName:key})));
        if (previous.some(Boolean)) await saveAll();
        else {
            const cache = await caches.open(name);
            const core = files.filter(file => /\.(html|css|js|webmanifest)$/.test(file) &&
                !['js/regions.js', 'js/subdivisions.js'].includes(file));
            await cache.addAll(core.map(file => new Request(absolute(file), {cache:'reload'})));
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
self.addEventListener('message', event => {
    const port = event.ports[0];
    if (!port || !['save', 'status'].includes(event.data)) return;
    event.waitUntil((async () => {
        try {
            if (event.data === 'save') await saveAll();
            const saved = await caches.match(marker, {cacheName:name});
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
