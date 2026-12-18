"""Generate the history timeline, static travel guides, compressed boundaries and offline file list."""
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


def boundaries(name):
    source = (ROOT / f'js/{name}.js').read_text(encoding='utf-8')
    return json.loads(source.split(f'const {name} = ', 1)[1].strip().rstrip(';'))


def static_guide(city):
    budget = city['dailyBudget']
    amount = f'{CURRENCIES[budget["currency"]]}{budget["min"]}–{budget["max"]}'
    region = '' if city['name'] == city['region'] else ' · ' + escape(city['region'])
    guide = ['<details class="static-guide">',
             f'<summary>{escape(city["name"])} · <span lang="zh">{escape(city["zh"])}</span>{region}</summary>',
             f'<p>{escape(city["outing"])}</p>',
             f'<p>{escape(city["season"])} · {amount} per person per day for food, local transport and entry fees.</p>',
             f'<p>{escape(city["transit"])}</p>']
    for place in city['places']:
        pick = ''
        if place['selection'] == 'editorPick':
            pick = (f'<a class="text-link" href="{escape(place["selectionSource"])}">Editor’s pick ↗</a> '
                    f'{escape(place["whyVisit"])}<br>')
        guide.append(f'<p><strong>{escape(place["name"])} · <span lang="zh">{escape(place["zh"])}</span></strong><br>'
                     f'{escape(place["locality"])} · {escape(place["category"])} · About {place["visitMinutes"]} min<br>'
                     f'{pick}{escape(place["tip"])}<br><span lang="zh">{escape(place["address"])}</span> '
                     f'<a class="text-link" href="{escape(place["source"])}">Place source ↗</a></p>')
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
            'name', 'zh', 'season', 'transit', 'dailyBudget', 'outing', 'walk', 'eat', 'budget'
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
                stop.get(field) for field in ('name', 'zh', 'locality', 'localityZh', 'address', 'addressEn', 'pinyin', 'tip')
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
            elif (stop['selection'] != 'editorPick' or not stop.get('whyVisit')
                  or not stop.get('selectionSource', '').startswith('https://')):
                raise ValueError(f"Missing recommendation or source for {stop['id']}")
    for region, total in coverage.items():
        if total < 5:
            raise ValueError(f"{region} needs at least five core attractions")


def travel_page(cities, regions):
    validate_guides(cities, regions)
    page = ROOT / 'html/travel.html'
    html = page.read_text(encoding='utf-8')
    counts = f"{sum(len(c['places']) for c in cities)} attractions across {len(regions)} regions"
    html = re.sub(r'\d+ attractions across \d+ regions', counts, html)
    # Escape '<' so text in the JSON cannot terminate the inert script element.
    data = compact(cities).replace('<', r'\u003c')
    blocks = {
        'static-guides': '\n                '.join(map(static_guide, cities)),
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


def offline_assets():
    paths = ['manifest.webmanifest', 'docs/map-data.txt', 'data/map.json.gz',
             'data/history.json', 'data/history-maps.json', 'data/modern_history.json',
             'img/history/LICENSE.txt', 'img/history/sources.zip',
             'img/city-map.svg', 'img/historical_site.webp', 'img/logo.webp', 'img/corner.webp']
    paths.extend('img/history/' + entry['map']['image']
                 for entry in load_json('history-maps.json')['dynasties'])
    for pattern in ('*.html', 'html/*.html', 'css/*.css', 'fonts/*.woff2', 'fonts/*-OFL.txt', 'js/*.js', 'img/desktop/*.svg',
                    'img/desktop/*.webp', 'img/apps/*.jpg', 'img/icon-*.png', 'audio/*.wav'):
        paths.extend(p.relative_to(ROOT).as_posix() for p in ROOT.glob(pattern))
    paths = sorted(set(paths))
    digest = hashlib.sha256()
    for path in paths + ['sw.js']:
        digest.update(path.encode())
        digest.update((ROOT / path).read_bytes())
    version = digest.hexdigest()[:16]
    return ('// Generated by scripts/build.py or scripts/build-history.js\n'
            f'const version = "{version}";\nconst files = {json.dumps(paths, indent=4)};\n')


def write_if_changed(name, content):
    path = ROOT / name
    if not path.exists() or path.read_bytes() != content:
        path.write_bytes(content)
        print('Updated', name)


if __name__ == '__main__':
    geometry = {key: boundaries(key) for key in ('regions', 'subdivisions')}
    travel = travel_page(load_json('cities.json'), geometry['regions'])
    history = history_page()
    # Keep identical boundary data intact across gzip and Python versions.
    compressed = ROOT / 'data/map.json.gz'
    if not compressed.exists() or json.loads(gzip.decompress(compressed.read_bytes())) != geometry:
        write_if_changed('data/map.json.gz', gzip.compress(compact(geometry).encode(), mtime=0))
    write_if_changed('html/travel.html', travel.encode())
    write_if_changed('html/history.html', history.encode())
    write_if_changed('offline-assets.js', offline_assets().encode())
