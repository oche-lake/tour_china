"""Read-only checks for the published pages, data, and offline inventory."""
import gzip
from html import unescape
from html.parser import HTMLParser
import json
import re
from urllib.parse import urlsplit

from build import (CATEGORIES, ROOT, boundaries, catalog_pages, history_page, load_json, modern_history_page,
                   offline_assets, travel_page, ui_strings)


LABEL_ATTRIBUTES = ('data-i18n', 'data-i18n-aria', 'data-i18n-placeholder')


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.links = []
        self.meta = {}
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
        if tag == 'a' and urlsplit(attrs.get('href', '')).netloc:
            assert attrs.get('target') == '_blank' and 'noopener' in attrs.get('rel', '').split(), \
                f'External link should open in a new tab: {attrs["href"]}'
        for name in ('href', 'src', 'data-src'):
            if name in attrs:
                self.links.append(attrs[name])
        if 'srcset' in attrs:
            self.links.extend(item.split()[0] for item in attrs['srcset'].split(','))


def check_i18n(pages):
    script = ROOT / 'js/i18n.js'
    strings = ui_strings()
    en, zh = strings['en'], strings['zh']
    assert {'category.' + name for name in CATEGORIES} <= en.keys(), 'Missing attraction category'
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
    helper_key = re.compile(r"""["'`]((?:history|modern|offline|travel|gallery|home|culture|apps)\.[\w.-]+)["'`]""")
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


def check_collection(name, groups):
    """Verify translation coverage without imposing a build step on the site."""
    source, en = load_json(name + '.json'), load_json(name + '.en.json')
    assert source['meta']['updatedAt'] == en['meta']['updatedAt']
    assert en['meta']['note'] and isinstance(en['meta'].get('reviewed'), bool)
    for group, key, fields in groups:
        ids = [row[key] for row in source[group]]
        assert len(ids) == len(set(ids)) and set(ids) == set(en[group]), (name, group)
        for row in source[group]:
            translation = en[group][row[key]]
            assert isinstance(translation.get('reviewed'), bool), row[key]
            for field in fields:
                value = translation[field]
                if isinstance(row[field], list):
                    assert isinstance(value, list) and len(value) == len(row[field]), (row[key], field)
                for part in value if isinstance(value, list) else [value]:
                    assert part.strip() and not CJK.search(part), (row[key], field, part)
    return source, en


def check_artwork(index, keys):
    images = load_json(index)
    assert images.keys() == set(keys), f'Check artwork coverage in {index}'
    for key, image in images.items():
        source = urlsplit(image['source'])
        assert source.scheme == 'https' and source.netloc, f'Missing image source for {key}'


def check_music():
    music, en = check_collection('music', [
        ('categories', 'id', ['description']),
        ('songs', 'id', ['title', 'artist']),
        ('singers', 'id', ['tags', 'representativeSongs']),
    ])
    assert all(song['category'] in en['categories'] for song in music['songs'])
    assert all(s['nameEn'] and len(s['representativeSongs']) == 3 for s in music['singers'])
    check_artwork('artist-images.json', (s['id'] for s in music['singers']))
    featured = {name for s in music['singers'] for name in (s['name'], s['name'].split('（')[0])}
    credits = {name for song in music['songs'] for name in song['artist'].split('、')}
    check_artwork('performer-images.json', credits - featured - {'传统民歌'})
    qishui = load_json('qishui.json')
    names = {s['name'].split('（')[0] for s in music['singers']}
    assert names <= qishui['artists'].keys() <= names | credits, 'Check Qishui artist links'
    assert qishui['tracks'].keys() <= en['songs'].keys(), 'Unknown Qishui track'
    assert qishui['playlists'].keys() <= en['songs'].keys() - qishui['tracks'].keys(), 'Check Qishui playlists'
    highlights = {s['id']: s['representativeSongs'] for s in music['singers']}
    for singer, tracks in qishui['highlights'].items():
        assert tracks.keys() <= set(highlights[singer]), f'Check Qishui highlights for {singer}'
    for group in (qishui['artists'], qishui['tracks'], qishui['playlists'], *qishui['highlights'].values()):
        for key, value in group.items():
            assert isinstance(value, str) and re.fullmatch(r'[0-9]{19}', value), f'Invalid Qishui ID for {key}'
    popularity = load_json('song-popularity.json')
    assert re.fullmatch(r'\d{4}-\d{2}-\d{2}', popularity['asOf'])
    tracks, artists = popularity['tracks'], popularity['artists']
    platforms = [('neteaseComments', 'neteaseUrl', 'https://music.163.com/song?id='),
                 ('qqComments', 'qqUrl', 'https://y.qq.com/n/ryqq/songDetail/'),
                 ('kugouOwners', 'kugouUrl', 'https://www.kugou.com/song/#hash=')]
    for stats, catalog in [(tracks, en['songs']), (artists, en['singers'])]:
        assert stats.keys() == catalog.keys(), 'Popularity data must cover the entire catalog'
        previous = 100
        for rank, record in enumerate(sorted(stats.values(), key=lambda s: s['rank']), 1):
            assert type(record['rank']) is int and record['rank'] == rank, 'Missing or duplicate rank'
            assert type(record['score']) in (int, float) and 0 <= record['score'] <= previous, rank
            previous = record['score']
    for key, record in tracks.items():
        for metric, link, prefix in platforms:
            count = record[metric]
            if count is None:
                assert record[link] is None, key
            else:
                assert type(count) is int and count >= 0 and record[link].startswith(prefix), key
        # The supplied coverage counts positive metrics. Keep an explicit zero in the export.
        available = sum(bool(record[metric]) for metric, _, _ in platforms)
        assert record['coverage'] == f'{available}/3' and available, key
        assert bool(record.get('note')) == bool(record.get('noteEn')), key
        assert type(record.get('live', False)) is bool, key
    for singer in music['singers']:
        name = singer['name'].split('（')[0]
        songs = [tracks[s['id']] for s in music['songs']
                 if name in {credit.split('（')[0] for credit in s['artist'].split('、')}]
        record = artists[singer['id']]
        assert len(songs) == record['trackCount'], name
        for metric, _, _ in platforms:
            assert record[metric] == sum(s[metric] or 0 for s in songs), (name, metric)
    print(f"Checked {len(music['songs'])} song titles and {len(music['singers'])} singer profiles.")


def check_games():
    games, en = check_collection('games', [
        ('genres', 'id', ['representative', 'note']),
        ('companies', 'name', ['headquarters', 'type', 'representative', 'note']),
        ('games', 'name', ['developer', 'genre', 'significance']),
    ])
    check_artwork('game-icons.json', (g['name'] for g in games['games']))
    selection = load_json('game-selection.json')
    assert set(selection['games']) <= set(en['games']), 'Unknown game in gallery'
    assert sum(len(s['ranks']) for s in selection['sources']) == len(selection['games'])
    for source in selection['sources']:
        assert source['url'].startswith('https://') and source['ranks'] == sorted(set(source['ranks']))
    devices = {platform for game in games['games'] for platform in game['platform']}
    assert devices == set(en['platforms'])
    assert all(p['name'] and isinstance(p.get('reviewed'), bool) for p in en['platforms'].values())
    labels = {}
    for game in games['games']:
        label = en['games'][game['name']]['genre']
        assert labels.setdefault(game['genre'], label) == label, game['genre']
        assert game['year'] is None or isinstance(game['year'], int)
    assert len(en['history']) == len(games['history'])
    for era, entry in zip(games['history'], en['history']):
        assert entry['description'] and entry['era'] and isinstance(entry.get('reviewed'), bool)
        assert len(era['milestones']) == len(entry['milestones'])
    for key in ('milestones', 'leagues'):
        assert len(games['esports'][key]) == len(en['esports'][key])
    assert len(en['culturalTraits']) == len(games['culturalTraits'])
    for topic in ('gameApproval', 'antiAddiction'):
        assert en['regulation'][topic]['name'] and en['regulation'][topic]['note']
    print(f"Checked {len(selection['games'])} gallery games from {len(games['games'])} catalog entries, "
          f"{len(labels)} genre labels and {len(devices)} platforms.")


def check_buses(html):
    """Keep the no-JS guide, payment options and English review file in sync."""
    source, en = load_json('buses.json'), load_json('buses.en.json')
    section = html.split('id="buses"', 1)[1].split('</section>', 1)[0]
    text = unescape(re.sub(r'<[^>]+>', '', section))
    assert source['meta']['updatedAt'] == en['meta']['updatedAt']
    assert en['meta']['updatedAt'] in text
    assert all(isinstance(en[key].get('reviewed'), bool) for key in ('meta', 'guide'))
    for group, key in [('fareModes', 'id'), ('paymentMethods', 'id'), ('cityExamples', 'en')]:
        assert set(en[group]) == {row[key] for row in source[group]}, f'Check bus translations for {group}'
        for row in source[group]:
            if key == 'id':
                assert row['nameEn'] in text and row['name'] in text
            assert isinstance(en[group][row[key]].get('reviewed'), bool)
    assert re.findall(r'data-payment="([^"]+)"', section) == [m['id'] for m in source['paymentMethods']]
    for method in en['paymentMethods'].values():
        assert method['summary'] in text and method['instructions'] in text
    rows = re.findall(r'<tr>(.*?)</tr>', section.split('<tbody>')[1], re.S)
    assert len(rows) == len(source['cityExamples'])
    for city, row in zip(source['cityExamples'], rows):
        assert city['en'] in row and city['city'] in row
        symbols = re.findall(r'aria-hidden="true">([✓–])', row)
        assert symbols == ['✓' if city[app] else '–' for app in ('alipay', 'wechat')], city['en']
        note = en['cityExamples'][city['en']]
        assert note.get('guideNote', note['note']) in unescape(row)
    assert len(en['tips']) == len(source['tips']) == section.count('<li>')
    assert all(tip['text'] in text and isinstance(tip.get('reviewed'), bool) for tip in en['tips'])


def check_guide_languages(pages, cities, subdivisions):
    for page in pages:
        if page.name == 'modern-history.html':
            continue
        html = page.read_text(encoding='utf-8')
        if page.name == 'apps.html':
            check_buses(html)
        intro = html.split('class="intro"', 1)[1].split('</p>', 1)[0]
        for language in ('en', 'zh'):
            marker = f'class="tr" lang="{language}"'
            assert all(marker in part for part in intro.split('</h1>')), f'{page.name} introduction needs {language}'
            if page.name == 'food.html':
                captions = re.findall(r'<span class="caption">(.*?)</summary>', html, re.S)
                assert captions and all(marker in c for c in captions), f'{page.name} captions need {language}'
            if page.name == 'apps.html':
                checklist = html.split('id="checklist"', 1)[1].split('</section>', 1)[0]
                labels = re.findall(r'<label>(.*?)</label>', checklist, re.S)
                assert labels and all(marker in label for label in labels), f'Checklist needs {language}'
                summaries = re.findall(r'<summary>(.*?)</summary>', html.split('<main>', 1)[1], re.S)
                assert summaries and all(marker in s for s in summaries), f'Apps summaries need {language}'
    for city in cities:
        for obj in [city, *city['places']]:
            for key, value in obj.items():
                if key in ('zh', 'address') or key.endswith('Zh'):
                    assert CJK.search(value), f'{obj["id"]} needs Chinese in {key}'
                if key in ('name', 'locality', 'addressEn', 'tip', 'whyVisit', 'outing', 'season', 'transit'):
                    assert value.strip() and not CJK.search(value), f'{obj["id"]} needs English in {key}'
    for region, detail in subdivisions.items():
        for place in detail['places']:
            assert len(place) == 4 and place[2].strip() and CJK.search(place[3]), f'{region} map label: {place}'


def check():
    pages = {p: Page(p) for p in [*ROOT.glob('*.html'), *ROOT.glob('html/*.html')]}
    check_i18n(pages)
    check_music()
    check_games()
    for name, expected in catalog_pages():
        assert (ROOT / name).read_text(encoding='utf-8') == expected, f'Rebuild {name}'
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
    assert f'探索{len(regions)}个地区的{len(places)}处景点' in travel
    geometry = json.loads(gzip.decompress((ROOT / 'data/map.json.gz').read_bytes()))
    assert geometry == {'regions': regions, 'subdivisions': boundaries('subdivisions')}, 'Rebuild map data'
    check_guide_languages(pages, cities, geometry['subdivisions'])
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
