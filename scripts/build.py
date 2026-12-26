"""Build the Culture galleries, history readers, travel guides, map and offline file list."""
from base64 import b64encode
import gzip
import hashlib
from html import escape
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
CURRENCIES = {'CNY': '¥', 'HKD': 'HK$', 'MOP': 'MOP$', 'TWD': 'NT$'}
CATEGORIES = {'Art', 'Gardens', 'Heritage', 'Museums', 'Nature', 'Neighborhoods',
              'Sacred sites', 'Views', 'Wildlife'}


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def load_json(name):
    return json.loads((ROOT / 'data' / name).read_text(encoding='utf-8'))


def history_page():
    """Use the site's own renderer for the no-JavaScript timeline."""
    node = shutil.which('node')
    jsc = Path('/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc')
    if node:
        command = [node, '-e', """
            const render = require('./js/history.js');
            const html = render(require('./data/history.json'), require('./data/history-maps.json'));
            process.stdout.write(JSON.stringify(html));
        """]
    elif sys.platform == 'darwin' and jsc.is_file():
        command = [str(jsc), '-e', """
            var module = {exports: {}};
            load('js/history.js');
            const html = module.exports(JSON.parse(read('data/history.json')),
                                        JSON.parse(read('data/history-maps.json')));
            print(JSON.stringify(html));
        """]
    else:
        raise SystemExit('The history renderer needs Node.js or the macOS JavaScriptCore shell.')
    # A truncated renderer response must fail before we replace the saved timeline.
    timeline = json.loads(subprocess.check_output(command, cwd=ROOT))
    html = (ROOT / 'html/history.html').read_text(encoding='utf-8')
    return replace_blocks(html, {'history': timeline}, indent_content=False)


def modern_history_page():
    """Bundle the source for file previews and a readable copy for browsers without JS."""
    data = load_json('modern_history.json')

    def pair(obj, *keys):
        def text(suffix):
            values = [obj[key + suffix] for key in keys]
            return escape(' · '.join(' · '.join(v) if isinstance(v, list) else v for v in values))
        return (f'<span class="tr" lang="en">{text("_en")}</span>'
                f'<span class="tr" lang="zh">{text("")}</span>')

    lines = ['<noscript><section class="modern-static">',
             '<label><input type="checkbox"> Show Chinese alongside English</label>',
             f'<h1>{pair(data, "title")}</h1>',
             f'<p>{pair(data, "scope")}</p>', '<h2>Timeline</h2>']
    sections = [('wars', 'Wars'), ('treaties', 'Treaties'), ('uprisings', 'Uprisings'),
                ('leaders', 'Leaders'), ('key_events', 'Key Events')]
    total = len(data['periods'])
    for number, period in enumerate(data['periods'], 1):
        lines.append(f'<details><summary>{pair(period, "period", "period_years")}</summary>'
                     f'<div id="reading-period-{number}" tabindex="-1" class="takeaway">'
                     f'<b>In one sentence</b><p>{pair(period, "summary")}</p></div>'
                     f'<p>{pair(period, "overview")}</p>')
        for key, title in sections:
            if not period[key]:
                continue
            lines.append(f'<h3>{title}</h3><ol>')
            for item in period[key]:
                name = 'name' if 'name' in item else 'event'
                date = 'years' if 'years' in item else 'date'
                fields = ('parties', 'leader', 'role', 'note', 'result', 'description')
                if key == 'treaties':
                    fields = ('content', 'impact')
                details = ''.join(f'<p>{pair(item, k)}</p>' for k in fields if k in item)
                if 'place' in item:
                    details += (f'<a class="event-map-link" href="html/travel.html?city={escape(item["place"])}#map">'
                                'See it on the map →</a>')
                lines.append(f'<li><strong>{pair(item, name, date)}</strong>{details}</li>')
            lines.append('</ol>')
        lines.append('<nav class="period-pager" aria-label="Historical periods">')
        if number > 1:
            lines.append(f'<a rel="prev" href="#reading-period-{number - 1}">← Previous</a>')
        lines.append(f'<span>Period {number} of {total}</span>')
        if number < total:
            lines.append(f'<a rel="next" href="#reading-period-{number + 1}">Next →</a>')
        lines.append('</nav>')
        lines.append('</details>')
    lines.append(f'<details><summary>About the timeline</summary><p>{pair(data, "timeline_note")}</p>'
                 f'<p>{pair(data, "territory_note")}</p></details>')
    for key, title in [('figures', 'Figures'), ('scientists', 'Scientists')]:
        lines.append(f'<h2>{title}</h2>')
        if key == 'figures':
            themes = {en: zh for person in data[key]
                      for zh, en in zip(person['themes'], person['themes_en'])}
            lines.append('<div class="static-figures"><fieldset class="static-themes"><legend>Themes</legend>'
                         '<label><input name="figure-theme" type="radio" value="" checked>All themes</label>')
            for en, zh in themes.items():
                name = pair({'theme': zh, 'theme_en': en}, 'theme')
                lines.append(f'<label><input name="figure-theme" type="radio" value="{escape(en)}">'
                             f'<span>{name}</span></label>')
            lines.append('</fieldset>')
        for person in data[key]:
            dates = person['birth'] + ('–' + person['death'] if person['death'] else '')
            if person.get('alive', person['death'] is None):
                dates += ' · Living'
            tags = f' data-themes="{escape(" ".join(person["themes_en"]))}"' if key == 'figures' else ''
            lines.append(f'<details{tags}><summary>{pair(person, "name")} · {escape(dates)}</summary>')
            if person.get('themes'):
                lines.append(f'<p><b>Themes</b> {pair(person, "themes")}</p>')
            for field in ('category', 'role', 'title', 'field', 'honors', 'note', 'contribution', 'famous_quote'):
                if person.get(field):
                    lines.append(f'<p>{pair(person, field)}</p>')
            lines.append('</details>')
        if key == 'figures':
            lines.append('</div>')
    lines.append('<h2>Relationships</h2>')
    for group in data['relationship_network']:
        lines.append(f'<details><summary>{pair(group, "relation")}</summary>'
                     f'<p>{pair(group, "parties")}</p><p>{pair(group, "note")}</p></details>')
    lines.append(f'<details><summary>Data and image notes</summary>'
                 f'<p>Reference date {pair(data, "reference_date")}</p><p>{pair(data, "alive_rule")}</p>')
    notes = data['image_notes']
    lines.extend(f'<p>{pair(notes, key)}</p>' for key in notes if not key.endswith('_en'))
    lines.append('</details><a href="data/modern_history.json" download>Download JSON ↓</a>'
                 '<p class="source-note">Based on the mainstream Chinese textbook narrative.</p></section></noscript>')
    source = compact(data).replace('<', r'\u003c')
    lines.append(f'<script type="application/json" id="modern-data">{source}</script>')
    html = (ROOT / 'modern-history.html').read_text(encoding='utf-8')
    return replace_blocks(html, {'modern-fallback': '\n        '.join(lines)})


def boundaries(name):
    source = (ROOT / f'js/{name}.js').read_text(encoding='utf-8')
    return json.loads(source.split(f'const {name} = ', 1)[1].strip().rstrip(';'))


def ui_strings():
    source = (ROOT / 'js/i18n.js').read_text(encoding='utf-8')
    return json.JSONDecoder().raw_decode(source.split('const STRINGS =', 1)[1].lstrip())[0]


def static_guide(city, strings):
    """Use the same translations in the native, script-free disclosure panels."""
    def pair(en, zh):
        return (f'<span class="tr" lang="en">{escape(en)}</span>'
                f'<span class="tr" lang="zh">{escape(zh)}</span>')

    def label(key):
        return pair(strings['en'][key], strings['zh'][key])

    def info(place, language, locality):
        labels = strings[language]
        duration = labels['travel.minutes'].format(count=place['visitMinutes'])
        return ' · '.join((locality, labels['category.' + place['category']], duration))

    budget = city['dailyBudget']
    amount = f'{CURRENCIES[budget["currency"]]}{budget["min"]}–{budget["max"]}'
    name, zh = city['name'], city['zh']
    if name != city['region']:
        name += ' · ' + city['region']
        zh += ' · ' + city['regionZh']
    estimate = pair(f'{city["season"]} · {amount} per person per day for food, local transport and entry fees.',
                    f'{city["seasonZh"]} · 每人每天约{amount}，含餐饮、市内交通和门票。')
    guide = ['<details class="static-guide">',
             f'<summary>{pair(name, zh)}</summary>',
             f'<p>{pair(city["outing"], city["outingZh"])}</p>',
             f'<p>{estimate}</p>',
             f'<p>{pair(city["transit"], city["transitZh"])}</p>']
    for place in city['places']:
        meta = pair(info(place, 'en', place['locality']), info(place, 'zh', place['localityZh']))
        pick = ''
        if place['selection'] == 'editorPick':
            pick = (f'<a class="text-link" href="{escape(place["selectionSource"])}" '
                    f'target="_blank" rel="noopener noreferrer">{label("travel.pick")}</a> '
                    f'{pair(place["whyVisit"], place["whyVisitZh"])}<br>')
        guide.append(f'<p><strong>{pair(place["name"], place["zh"])}</strong><br>{meta}<br>'
                     f'{pick}{pair(place["tip"], place["tipZh"])}<br>{pair(place["addressEn"], place["address"])} '
                     f'<a class="text-link" href="{escape(place["source"])}" '
                     f'target="_blank" rel="noopener noreferrer">{label("travel.source")}</a></p>')
    return '\n                    '.join(guide) + '\n                </details>'


def validate_guides(cities, regions):
    ids = set()
    names = {r['name']: r['zh'] for r in regions}
    coverage = dict.fromkeys(names, 0)
    places = set()
    for city in cities:
        if city['region'] not in names or city['regionZh'] != names[city['region']]:
            raise ValueError(f"Unknown map region for {city['id']}")
        if not city['places'] or any(not city.get(needed) for needed in (
            'name', 'zh', 'season', 'seasonZh', 'transit', 'transitZh', 'dailyBudget',
            'outing', 'outingZh', 'walk', 'eat', 'budget'
        )):
            raise ValueError(f"Incomplete guide: {city['id']}")
        budget = city['dailyBudget']
        if budget['currency'] not in CURRENCIES or not 0 < budget['min'] <= budget['max']:
            raise ValueError(f"Invalid daily budget for {city['id']}")
        for item in [city, *city['places']]:
            if not re.fullmatch('[a-z0-9-]+', item['id']) or item['id'] in ids:
                raise ValueError(f"Invalid or duplicate ID: {item['id']}")
            ids.add(item['id'])
            if not (73 < item['lon'] < 136 and 17 < item['lat'] < 54):
                raise ValueError(f"Unexpected coordinates for {item['id']}")
        for stop in city['places']:
            if not stop['source'].startswith('https://') or not all(
                stop.get(field) for field in ('name', 'zh', 'locality', 'localityZh', 'address', 'addressEn',
                                              'pinyin', 'tip', 'tipZh')
            ):
                raise ValueError(f"Incomplete stop: {stop['id']}")
            identity = (city['region'], stop['localityZh'], stop['zh'])
            if identity in places:
                raise ValueError(f"Duplicate attraction: {stop['id']}")
            places.add(identity)
            if stop['category'] not in CATEGORIES or not isinstance(stop['visitMinutes'], int) or stop['visitMinutes'] <= 0:
                raise ValueError(f"Invalid category or duration for {stop['id']}")
            if stop['selection'] == 'core':
                coverage[city['region']] += 1
            elif (stop['selection'] != 'editorPick' or not stop.get('whyVisit') or not stop.get('whyVisitZh')
                  or not stop.get('selectionSource', '').startswith('https://')):
                raise ValueError(f"Missing recommendation or source for {stop['id']}")
    for region, total in coverage.items():
        if total < 5:
            raise ValueError(f"{region} needs at least five core attractions")


def travel_page(cities, regions):
    validate_guides(cities, regions)
    page = ROOT / 'html/travel.html'
    html = page.read_text(encoding='utf-8')
    total = sum(len(c['places']) for c in cities)
    counts = f"{total} attractions across {len(regions)} regions"
    html = re.sub(r'\d+ attractions across \d+ regions', counts, html)
    html = re.sub(r'探索\d+个地区的\d+处景点', f'探索{len(regions)}个地区的{total}处景点', html)
    strings = ui_strings()
    # Escape '<' so text in the JSON cannot terminate the inert script element.
    data = compact(cities).replace('<', r'\u003c')
    blocks = {
        'static-guides': '\n                '.join(static_guide(city, strings) for city in cities),
        'city-data': f'<script type="application/json" id="city-data">{data}</script>'
    }
    return replace_blocks(html, blocks)


def replace_blocks(html, blocks, indent_content=True):
    for key, content in blocks.items():
        start, end = f'<!-- {key}:start -->', f'<!-- {key}:end -->'
        prefix, rest = html.split(start)
        _, suffix = rest.split(end)
        indent = prefix.rsplit('\n', 1)[-1]
        if indent_content:
            content = indent + content
        html = prefix + start + '\n' + content + '\n' + indent + end + suffix
    return html


def featured_games():
    names = load_json('game-selection.json')['games']
    if len(names) != 9 or len(set(names)) != 9:
        raise ValueError('Select nine distinct games for the gallery')
    return names


def catalog_pages():
    """Keep each gallery self-contained, including previews opened with file://."""
    collections = {
        'html/culture.html': dict(source='music', en='music.en', photos='artist-images',
                                  performers='performer-images', popularity='song-popularity', qishui='qishui'),
        'html/games.html': dict(source='games', en='games.en', icons='game-icons'),
    }
    for page, files in collections.items():
        data = {key: load_json(name + '.json') for key, name in files.items()}
        if 'icons' in data:
            # Keep the research catalog intact, but publish just the selected cards in chart order.
            names = featured_games()
            games = {game['name']: game for game in data['source']['games']}
            data['source']['games'] = [games[name] for name in names]
            data['en']['games'] = {name: data['en']['games'][name] for name in names}
            data['icons'] = {name: data['icons'][name] for name in names}
        # Portrait sources document the images, not the artists' listening links.
        for key in ('photos', 'performers'):
            for image in data.get(key, {}).values():
                del image['source']
        payload = compact(data).replace('<', r'\u003c')
        script = f'<script type="application/json" id="catalog-data">{payload}</script>'
        html = (ROOT / page).read_text(encoding='utf-8')
        yield page, replace_blocks(html, {'catalog-data': script})


def integrity_hash(content):
    return 'sha256-' + b64encode(hashlib.sha256(content).digest()).decode('ascii')


def offline_assets():
    paths = ['manifest.webmanifest', 'docs/map-data.txt', 'data/map.json.gz',
             'data/buses.json', 'data/buses.en.json', 'data/bus-transit.md',
             'data/music.json', 'data/music.en.json',
             'data/games.json', 'data/games.en.json',
             'data/history.json', 'data/history-maps.json', 'data/glossary.json', 'data/modern_history.json',
             'img/history/LICENSE.txt', 'img/history/sources.zip',
             'img/city-map.svg', 'img/logo.webp', 'img/corner.webp']
    paths.extend('img/history/' + entry['map']['image']
                 for entry in load_json('history-maps.json')['dynasties'])
    for directory, index in [('artists', 'artist-images.json'), ('performers', 'performer-images.json'),
                             ('games', 'game-icons.json')]:
        entries = load_json(index)
        names = featured_games() if directory == 'games' else entries
        for name in names:
            entry = entries[name]
            if not re.fullmatch(r'[a-z0-9-]+\.(jpg|webp|png|ico)', entry['file']):
                raise ValueError(f"Invalid image in {index}: {entry['file']}")
            paths.append(f"img/{directory}/{entry['file']}")
    for pattern in ('*.html', 'html/*.html', 'css/*.css', 'fonts/*.woff2', 'fonts/*-OFL.txt', 'js/*.js', 'img/desktop/*.svg',
                    'img/desktop/*.webp', 'img/apps/*.jpg', 'img/icon-*.png', 'audio/*.wav'):
        paths.extend(p.relative_to(ROOT).as_posix() for p in ROOT.glob(pattern))
    paths = sorted(set(paths))
    digest = hashlib.sha256()
    integrity = []
    for path in paths:
        content = (ROOT / path).read_bytes()
        digest.update(path.encode())
        digest.update(content)
        hashes = integrity_hash(content)
        # Some servers send the .gz file with Content-Encoding: gzip.
        if path == 'data/map.json.gz':
            hashes += ' ' + integrity_hash(gzip.decompress(content))
        integrity.append(hashes)
    digest.update(b'sw.js')
    digest.update((ROOT / 'sw.js').read_bytes())
    version = digest.hexdigest()[:16]
    return ('// Generated by scripts/build.py or scripts/build-history.js\n'
            f'const version = "{version}";\n'
            f'const integrity = {json.dumps(integrity, indent=4)};\n'
            f'const files = {json.dumps(paths, indent=4)};\n')


def write_if_changed(name, content):
    path = ROOT / name
    if not path.exists() or path.read_bytes() != content:
        path.write_bytes(content)
        print('Updated', name)


if __name__ == '__main__':
    geometry = {key: boundaries(key) for key in ('regions', 'subdivisions')}
    travel = travel_page(load_json('cities.json'), geometry['regions'])
    history = history_page()
    modern = modern_history_page()
    # Keep identical boundary data intact across gzip and Python versions.
    compressed = ROOT / 'data/map.json.gz'
    if not compressed.exists() or json.loads(gzip.decompress(compressed.read_bytes())) != geometry:
        write_if_changed('data/map.json.gz', gzip.compress(compact(geometry).encode(), mtime=0))
    write_if_changed('html/travel.html', travel.encode())
    write_if_changed('html/history.html', history.encode())
    write_if_changed('modern-history.html', modern.encode())
    for page, html in catalog_pages():
        write_if_changed(page, html.encode())
    write_if_changed('offline-assets.js', offline_assets().encode())
