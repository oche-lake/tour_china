"""Read-only checks for the published pages, data, and offline inventory."""
import gzip
from html.parser import HTMLParser
import json
import re
from urllib.parse import urlsplit

from build import ROOT, boundaries, history_page, load_json, modern_history_page, offline_assets, travel_page


LABEL_ATTRIBUTES = ('data-i18n', 'data-i18n-aria', 'data-i18n-placeholder')


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.meta = {}
        self.cities = set()
        self.rel = set()
        self.in_head = False
        self.i18n_scripts = []
        self.labels = set()
        self.feed(path.read_text(encoding='utf-8'))
        self.close()

    def handle_endtag(self, tag):
        if tag == 'head':
            self.in_head = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'head':
            self.in_head = True
        if tag == 'script' and urlsplit(attrs.get('src', '')).path.endswith('/i18n.js'):
            self.i18n_scripts.append((self.in_head, attrs))
        for name in LABEL_ATTRIBUTES:
            if name in attrs:
                self.labels.add(attrs[name] or '')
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


def check_i18n(pages):
    script = ROOT / 'js/i18n.js'
    source = script.read_text(encoding='utf-8')
    strings, _ = json.JSONDecoder().raw_decode(source.split('const STRINGS =', 1)[1].lstrip())
    en, zh = strings['en'], strings['zh']
    assert en.keys() == zh.keys(), f'Missing translations for {sorted(en.keys() ^ zh.keys())}'
    for key in en:
        assert en[key].strip() and zh[key].strip(), f'Empty translation for {key}'
        assert sorted(re.findall(r'{\w+}', en[key])) == sorted(re.findall(r'{\w+}', zh[key])), key
    for path, page in pages.items():
        assert len(page.i18n_scripts) == 1, f'{path.name} must load js/i18n.js once'
        head, attrs = page.i18n_scripts[0]
        src = urlsplit(attrs['src'])
        assert not src.scheme and not src.netloc and (path.parent / src.path).resolve() == script, path
        assert head and not {'async', 'defer', 'nomodule'}.intersection(attrs) and \
            attrs.get('type', '') in ('', 'text/javascript', 'application/javascript'), \
            f'{path.name} must load i18n.js synchronously in the head'
        assert page.labels <= en.keys(), f'{path.name} has unknown keys {sorted(page.labels - en.keys())}'

    # Cover template markup, JS attribute assignments, RR.t calls and literal
    # keys passed through the topic, pager and offline status helpers.
    lookup = re.compile(r"""(?:\bdata-i18n(?:-aria|-placeholder)?\s*=|\bdataset\.i18n(?:Aria|Placeholder)?\s*=
                           |setAttribute\(\s*["']data-i18n(?:-aria|-placeholder)?["']\s*,|\bRR\.t\()
                           \s*["'`]([^"'`]*)["'`]""", re.X)
    helper_key = re.compile(r"""["'`]((?:history|modern|offline)\.[\w.-]+)["'`]""")
    for path in ROOT.rglob('*.js'):
        code = path.read_text(encoding='utf-8')
        keys = set(lookup.findall(code)) | set(helper_key.findall(code))
        assert keys <= en.keys(), f'{path.name} has unknown keys {sorted(keys - en.keys())}'
    print(f'Checked {len(en)} English and Chinese labels and language scripts on {len(pages)} pages.')


CJK = re.compile(r'[\u2e80-\u31ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff\uff01-\uffef\U00020000-\U000323af]')


def check_translations(history, maps, glossary, modern):
    def english(value, path):
        assert isinstance(value, str) and value.strip(), f'Missing English text at {path}'
        assert not CJK.search(value), f'CJK character in {path}: {value}'

    for term, entry in glossary.items():
        english(entry.get('en'), f'glossary.{term}.en')
        assert entry.get('pinyin', '').strip(), f'Missing pinyin for {term}'

    # Check required pairs even when a translation key has been removed entirely.
    def record(obj, required, path, *, allow_empty=False):
        keys = set(required.split()) | {k[:-3] for k in obj if k.endswith('_en')}
        for key in sorted(keys):
            field = f'{path}.{key}_en'
            zh, en = obj.get(key), obj.get(key + '_en')
            if isinstance(zh, list):
                assert isinstance(en, list) and len(zh) == len(en) and (zh or allow_empty), f'Unmatched list at {field}'
            else:
                zh, en = [zh], [en]
            for i, (source, translation) in enumerate(zip(zh, en)):
                item = f'{field}[{i}]' if isinstance(obj.get(key), list) else field
                assert isinstance(source, str) and source.strip(), f'Missing source for {item}'
                english(translation, item)
                if source in glossary:
                    name = glossary[source]['en']
                    assert name.casefold() in translation.casefold(), f'{item} should use {name}'

    record(history, 'title scope', 'history')
    for i, dynasty in enumerate(history['dynasties']):
        path = f'history.dynasties[{i}]'
        record(dynasty, 'dynasty period summary', path)
        record(dynasty['territory'], 'summary key_regions notes', path + '.territory')
        for j, ruler in enumerate(dynasty['emperors']):
            record(ruler, 'name reign note', f'{path}.emperors[{j}]')
        for j, event in enumerate(dynasty['core_events']):
            record(event, 'event date description', f'{path}.core_events[{j}]')
    record(maps, '', 'history-maps')
    for i, entry in enumerate(maps['dynasties']):
        path = f'history-maps.dynasties[{i}]'
        record(entry, '', path)
        record(entry['map'], 'labels', path + '.map')
        if 'area_km2' in entry:
            record(entry['area_km2'], 'display note', path + '.area_km2')

    # Object collections share one order. Only arrays of text need a parallel array,
    # including empty honors lists. Keep dates of birth/death and portrait URLs raw.
    def modern_record(obj, path):
        required = []
        for key, value in obj.items():
            if key.endswith('_en') or key in ('image', 'birth', 'death', 'place'):
                continue
            if isinstance(value, str) or key in ('content', 'honors', 'parties', 'themes'):
                required.append(key)
            elif isinstance(value, dict):
                modern_record(value, f'{path}.{key}')
            elif isinstance(value, list):
                if any(isinstance(item, str) for item in value):
                    required.append(key)
                else:
                    for i, item in enumerate(value):
                        modern_record(item, f'{path}.{key}[{i}]')
        record(obj, ' '.join(required), path, allow_empty=True)

    modern_record(modern, 'modern_history')
    names = {p['name']: p['name_en'] for p in modern['figures'] + modern['scientists']}
    for group in modern['relationship_network']:
        for zh, en in zip(group['parties'], group['parties_en']):
            assert zh not in names or en == names[zh], f'Inconsistent relationship name for {zh}'
    for period in modern['periods']:
        for leader in period['leaders']:
            name = leader['name']
            assert name not in names or leader['name_en'] == names[name], f'Inconsistent leader name for {name}'


def check_learning(history, modern, city_ids):
    themes = {'改革': 'Reform', '抵抗': 'Resistance', '科学': 'Science',
              '外交': 'Diplomacy', '革命': 'Revolution'}
    used = set()
    for figure in modern['figures']:
        tags = figure.get('themes')
        assert isinstance(tags, list) and len(tags) == len(set(tags)), f'Check themes for {figure["name"]}'
        assert set(tags) <= themes.keys(), f'Unknown theme for {figure["name"]}'
        assert figure.get('themes_en') == [themes[t] for t in tags], f'Theme mismatch for {figure["name"]}'
        used.update(tags)
    assert used == themes.keys(), 'The theme filters must cover all five themes'

    linked = 0
    periods = history['dynasties'] + modern['periods']
    for period in periods:
        name = period.get('dynasty', period['period'])
        for key in ('summary', 'summary_en'):
            summary = period.get(key)
            assert isinstance(summary, str) and summary.strip(), f'Missing {key} for {name}'
            assert len(summary.split()) <= 25, f'Long {key} for {name}'
        for section in ('core_events', 'key_events', 'wars', 'treaties', 'uprisings', 'leaders'):
            for item in period.get(section, []):
                if 'place' in item:
                    city = item['place']
                    assert isinstance(city, str) and city in city_ids, f'Unknown place {city!r} in {name}.{section}'
                    linked += 1
    print(f'Checked {len(periods)} takeaways, {len(used)} figure themes and {linked} event links.')


def check_history(city_ids):
    history, maps = load_json('history.json'), load_json('history-maps.json')
    glossary = load_json('glossary.json')
    modern = load_json('modern_history.json')
    check_translations(history, maps, glossary, modern)
    check_learning(history, modern, city_ids)
    dynasties, atlas = history['dynasties'], maps['dynasties']
    print(f"Checked translations for {sum(len(d['emperors']) for d in dynasties)} rulers, "
          f"{sum(len(d['core_events']) for d in dynasties)} events and {len(glossary)} glossary terms.")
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

    for period in modern['periods']:
        assert isinstance(period['period_years'], str) and period['overview'], period['period']
        for section in ('wars', 'treaties', 'uprisings', 'leaders', 'key_events'):
            assert isinstance(period[section], list), (period['period'], section)
    for group, field in [('figures', 'category'), ('scientists', 'field')]:
        people = modern[group]
        assert len({p['name'] for p in people}) == len(people), f'Duplicate name in {group}'
        assert all(p[field] for p in people), f'Missing {field} in {group}'
    assert all(isinstance(g['parties'], list) for g in modern['relationship_network'])
    assert (ROOT / 'modern-history.html').read_text(encoding='utf-8') == modern_history_page(), 'Rebuild Modern History'
    print(f"History checked {len(dynasties)} dynasties, {len(modern['periods'])} modern periods, "
          f"{len(modern['figures'])} figures and {len(modern['scientists'])} scientists.")


def check():
    pages = {p: Page(p) for p in [*ROOT.glob('*.html'), *ROOT.glob('html/*.html')]}
    check_i18n(pages)
    cities = load_json('cities.json')
    check_history({city['id'] for city in cities})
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
