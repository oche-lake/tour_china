"""Recreate local WOFF2 subsets from Google Fonts TTFs with FontTools and Brotli."""
from pathlib import Path
import re
import shutil
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1])
output = ROOT / 'fonts'
output.mkdir(exist_ok=True)
paths = ['*.html', 'html/*.html', 'js/*.js', 'css/*.css', 'data/cities.json',
         'data/music.json', 'data/games.json',
         'data/history.json', 'data/history-maps.json', 'data/glossary.json', 'data/modern_history.json']
text = ''.join(file.read_text(encoding='utf-8') for pattern in paths for file in ROOT.glob(pattern))
han = set(re.findall(r'[\u3000-\u303f\u3400-\u9fff\uff01-\uff60]', text))
latin = set(map(chr, range(32, 127))) | set(re.findall(r'[\u0020-\u024f\u1e00-\u1eff\u2000-\u206f]', text))
# Keep tone-marked vowels in the local fallback for letters missing from Playfair.
han.update(c for c in latin if not c.isascii() and c.isalpha())
for family, filename, glyphs, weight in [
    ('NotoSansSC', 'noto-sans-sc', han, (400, 700)),
    ('NotoSerifSC', 'noto-serif-sc', han, (400, 700)),
    ('PlayfairDisplay', 'display', latin, (400, 700)),
    ('PlayfairDisplay-Italic', 'display-italic', latin, 450),
]:
    face = TTFont(source / (family + '.ttf'), recalcTimestamp=False)
    options = subset.Options()
    options.name_IDs += [13, 14]
    font_subset = subset.Subsetter(options=options)
    font_subset.populate(text=''.join(sorted(glyphs)))
    font_subset.subset(face)
    instantiateVariableFont(face, {'wght': weight}, inplace=True)
    if family.startswith('PlayfairDisplay'):
        # The OFL reserves the original family name for the unmodified font.
        for record in face['name'].names:
            if record.nameID in (1, 3, 4, 6, 16, 21, 25):
                record.string = record.toUnicode().replace('Playfair Display', 'Routes Display').replace(
                    'PlayfairDisplay', 'RoutesDisplay').encode(record.getEncoding())
    face.flavor = 'woff2'
    face.save(output / (filename + '.woff2'))
    license_file = family.split('-')[0] + '-OFL.txt'
    shutil.copyfile(source / license_file, output / license_file)
    print(filename, len(face.getBestCmap()), 'characters')
