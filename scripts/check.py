"""Read-only checks for the published pages, data, and offline inventory."""
import gzip
from html.parser import HTMLParser
import json
import re
from urllib.parse import urlsplit

from build import ROOT, boundaries, history_page, load_json, offline_assets, travel_page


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
        if 'srcset' in attrs:
            self.links.extend(item.split()[0] for item in attrs['srcset'].split(','))
        if 'data-map-city' in attrs:
            self.cities.add(attrs['data-map-city'])


def check_history():
    dynasties = load_json('history.json')['dynasties']
    atlas = load_json('history-maps.json')['dynasties']
    periods = {(d['dynasty'], d['period']) for d in dynasties}
    assert len(periods) == len(dynasties) == len(atlas), 'Check missing or duplicate history entries'
    assert periods == {(d['dynasty'], d['period']) for d in atlas}, 'Map and timeline periods differ'
    for entry in atlas:
        chart = entry['map']
        assert re.fullmatch(r'[a-z-]+\.svg', chart['image']) and chart['labels'], entry['dynasty']
        assert (ROOT / 'img/history' / chart['image']).is_file(), chart['image']
        if chart.get('snapshot'):
            assert isinstance(chart.get('year'), int), entry['dynasty']
        if 'area_km2' in entry:
            assert entry['area_km2']['value'] > 0 and chart.get('year'), entry['dynasty']
    assert (ROOT / 'html/history.html').read_text(encoding='utf-8') == history_page(), 'Rebuild Ancient History'

    modern = load_json('modern_history.json')
    for period in modern['periods']:
        assert isinstance(period['period_years'], str) and period['overview'], period['period']
        for section in ('wars', 'treaties', 'uprisings', 'leaders', 'key_events'):
            assert isinstance(period[section], list), (period['period'], section)
    for group, field in [('figures', 'category'), ('scientists', 'field')]:
        people = modern[group]
        assert len({p['name'] for p in people}) == len(people), f'Duplicate name in {group}'
        assert all(p[field] for p in people), f'Missing {field} in {group}'
    assert all(isinstance(g['parties'], list) for g in modern['relationship_network'])
    print(f"History checked {len(dynasties)} dynasties, {len(modern['periods'])} modern periods, "
          f"{len(modern['figures'])} figures and {len(modern['scientists'])} scientists.")


def check():
    pages = {p: Page(p) for p in [*ROOT.glob('*.html'), *ROOT.glob('html/*.html')]}
    check_history()
    cities = load_json('cities.json')
    regions = boundaries('regions')
    places = [p for c in cities for p in c['places']]
    picks = sum(p['selection'] == 'editorPick' for p in places)
    assert len(places) >= 200 and picks >= 30, 'Missing attractions or editorial picks'
    travel = (ROOT / 'html/travel.html').read_text(encoding='utf-8')
    assert travel == travel_page(cities, regions), 'Rebuild the embedded and static travel guides'
    assert travel.count('class="static-guide"') == len(cities)
    static = travel.split('<!-- static-guides:start -->')[1].split('<!-- static-guides:end -->')[0]
    assert static.count('Place source ↗') == len(places) and static.count('Editor’s pick ↗') == picks
    assert travel.count(f'{len(places)} attractions across {len(regions)} regions') == 3
    assert all(p.cities <= {c['name'] for c in cities} for p in pages.values())
    geometry = json.loads(gzip.decompress((ROOT / 'data/map.json.gz').read_bytes()))
    assert geometry == {'regions': regions, 'subdivisions': boundaries('subdivisions')}, 'Rebuild map data'
    inventory = (ROOT / 'offline-assets.js').read_text(encoding='utf-8')
    assert inventory == offline_assets(), 'Rebuild the offline asset list and version'
    offline = {ROOT / path for path in json.loads(inventory.split('const files = ')[1].strip().rstrip(';'))}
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
