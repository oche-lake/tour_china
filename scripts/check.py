"""Run from the repository root after scripts/build.py. No external dependencies."""
import gzip
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

from build import ROOT, boundaries


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.meta = {}
        self.cities = set()
        self.rel = set()
        self.feed(path.read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            assert attrs['id'] not in self.ids, f"Duplicate ID {attrs['id']}"
            self.ids.add(attrs['id'])
        if tag == 'meta':
            self.meta[attrs.get('property', attrs.get('name'))] = attrs.get('content')
        if tag == 'link':
            self.rel.add(attrs.get('rel'))
        for name in ('href', 'src', 'data-src'):
            if name in attrs:
                self.links.append(attrs[name])
        if 'data-map-city' in attrs:
            self.cities.add(attrs['data-map-city'])


def check():
    pages = {p: Page(p) for p in [ROOT / 'index.html', *ROOT.glob('html/*.html')]}
    cities = json.loads((ROOT / 'data/cities.json').read_text(encoding='utf-8'))
    travel = (ROOT / 'html/travel.html').read_text(encoding='utf-8')
    embedded = travel.split('id="city-data">')[1].split('</script>')[0]
    assert json.loads(embedded) == cities, 'Rebuild the embedded guides'
    assert travel.count('class="static-guide"') == len(cities)
    assert all(p.cities <= {c['name'] for c in cities} for p in pages.values())
    for key, value in json.loads(gzip.decompress((ROOT / 'data/map.json.gz').read_bytes())).items():
        assert value == boundaries(key), f'Rebuild {key} boundaries'
    inventory = (ROOT / 'offline-assets.js').read_text().split('const files = ')[1]
    offline = {ROOT / path for path in json.loads(inventory.strip().rstrip(';'))}
    assert all(path.is_file() for path in offline)
    assert ROOT / 'data/map.json.gz' in offline
    for path, page in pages.items():
        assert all(page.meta.get(field) for field in (
            'description', 'og:title', 'og:description', 'og:image', 'og:url', 'og:type'))
        assert {'canonical', 'icon', 'manifest'} <= page.rel
        image = urlsplit(page.meta['og:image']).path.split('/img/')[1]
        assert (ROOT / 'img' / image).is_file()
        for link in page.links:
            url = urlsplit(link)
            if url.scheme or url.netloc:
                continue
            target = (path.parent / url.path).resolve() if url.path else path
            assert target in offline, f'{path.name} links to missing offline asset {link}'
            if url.fragment:
                assert url.fragment in pages[target].ids, f'Broken anchor {link}'
            if url.query.startswith('city='):
                assert url.query[5:] in {c['id'] for c in cities}, link
    for css in ROOT.glob('css/*.css'):
        for asset in re.findall(r'url\("([^"]+)"\)', css.read_text()):
            assert (css.parent / asset).resolve() in offline, asset
    for icon in json.loads((ROOT / 'manifest.webmanifest').read_text())['icons']:
        assert ROOT / icon['src'] in offline
    print(f"Checked {len(pages)} pages, {len(cities)} guides, "
          f"{sum(len(c['places']) for c in cities)} stops and {len(offline)} offline assets.")


if __name__ == '__main__':
    check()
