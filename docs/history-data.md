# Editing the history timeline

[Ancient History](../html/history.html) has two data sources and an editorial glossary. The [timeline](../data/history.json) contains the text. The [atlas](../data/history-maps.json) identifies the maps and records estimates of peak area. The [glossary](../data/glossary.json) gives editors a shared English name and tone-marked pinyin for each of 60 Chinese terms. The page renders the translations stored in the timeline and atlas, so readers do not need a translation service.

## What goes where

The root of `history.json` has `title`, `title_en`, `scope`, `scope_en` and an ordered `dynasties` array. Each row below describes part of a dynasty record. Keep each English field beside its source field.

| Content | Source | English |
| --- | --- | --- |
| Name and period | `dynasty`, `period` | `dynasty_en`, `period_en` |
| In one sentence | `summary` | `summary_en` |
| Territory | `territory.summary`, `territory.notes` | `territory.summary_en`, `territory.notes_en` |
| Region list | `territory.key_regions[]` | `territory.key_regions_en[]` |
| Ruler in `emperors[]` | `name`, `reign`, `note` | `name_en`, `reign_en`, `note_en` |
| Event in `core_events[]` | `event`, `date`, `description` | `event_en`, `date_en`, `description_en` |

Keep the order of the periods, rulers and events. A date can fall outside its period. For instance, the [Three Kingdoms entry](../html/history.html#era-three-kingdoms) includes Wei, Shu Han and Wu together, and the Battle of Red Cliffs in 208 appears last. All timeline dates are display strings. Preserve unknown dates, qualifications and each approximation. Use `c. 2070–c. 1600 BCE`, `221–207 BCE`, `202 BCE–9 CE` and `1368–1644` as formatting examples.

### Reading across 1840

The [Qing section](../html/history.html#era-qing) links to [Modern History](../modern-history.html), which links back to the same section. Each ancient dynasty and each entry in [the modern timeline](../data/modern_history.json) under `periods[]` has a one-sentence `summary` and `summary_en`. Keep each to 25 words or fewer and draw on the existing account. The longer `territory.summary` describes the ancient map. The modern `overview` gives the fuller account of each period.

An event can have an optional `place` containing a **city** `id` from [cities.json](../data/cities.json). Use it when a guide lists a directly related site or memorial. Omit the field otherwise. The link opens the city guide at `travel.html?city=<id>#map`. The city ID is shared across languages. Ancient `core_events`, modern `key_events` and modern topic records such as `uprisings` support this link.

### Modern figure themes

Each item in `figures[]` has parallel `themes[]` and `themes_en[]` lists. Pair 改革 with Reform, 抵抗 with Resistance, 科学 with Science, 外交 with Diplomacy and 革命 with Revolution. A theme identifies a subject in the account. It does not indicate the person's position on it. Use two empty arrays when no theme fits. Keep the original `category` and `name` keys intact.

Readers can combine one theme with a category and a name search. Scientists keep their own field filter. Without JavaScript, native links move between periods and radio buttons filter the static figures in browsers supporting CSS `:has()`. Other browsers show the full list.

### Matching the atlas

The atlas has its own `dynasties` array. The renderer finds the entry whose original `dynasty` **and** `period` strings match exactly. Keep spelling, punctuation and spacing intact. The `anchors` map in [js/history.js](../js/history.js) assigns the stable `#era-…` links using the original names. Preserve existing slugs when adding a new one.

- `map.image` names an SVG in [img/history](../img/history/). `map.labels[]` and `map.labels_en[]` supply the image description in the same order. The labels drawn inside the SVG remain in the source language.
- The first five maps show sites and regional centers. The other 15 have a `snapshot` identifier and a numeric `year`, with negative years for BCE. `has_overlays` enables the striped-area legend. `geojson_url`, `usage` and `caveat` record source information where supplied. The page uses local SVGs.
- Six entries have `area_km2`. Preserve the numeric `value` in square kilometers. Translate `display` and `note` into `display_en` and `note_en`, including the different estimates and qualifications. The shaded area and the estimate may represent different definitions of control.
- The Qin atlas entry retains an additional `territory.summary`. The page takes its narrative from `history.json` for every period.

## Editorial basis

Use the Chinese term as the key in `glossary.json`. Each value has `en` and `pinyin`. Use the English form consistently in headings, narrative, map labels and estimates. For example, the glossary gives `Jingkang Incident` for 靖康之变 and `Zheng He` for 郑和. Pinyin is an editorial reference. It does not appear in the reading text.

Translate the supplied account faithfully. Preserve attribution such as “Chinese textbooks present…” wherever the source refers to 教材. Keep legendary accounts, archaeological evidence and qualified estimates distinct. Flag conflicting statements for review without changing the source or silently reconciling them in translation.

Background references include the [Ministry of Education curriculum](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582345700037.pdf), [People’s Education Press](https://www.pep.com.cn/products/jc/czjks/201802/t20180227_1922743.shtml), [National Museum of China](https://www.chnmuseum.cn/portals/0/web/zt/gudai/default.html?d=123) and [chronology published by the central government liaison office](https://www.locpg.gov.cn/zggq/2014-01/04/c_125956418.htm). The [map source archive](../img/history/sources.zip) contains the background data and rendering scripts.

## Rebuild and check

1. Edit paired fields in small batches. Check that each list stays aligned by index. If you introduce new characters, follow the [font instructions](../README.md#fonts-and-responsive-images).
2. Run `python3 scripts/build.py` from the repository root with Node.js available. The build runs the ancient renderer, regenerates the static reader and embedded data in `modern-history.html`, and updates `offline-assets.js`.
3. Run `python3 scripts/check.py`. It checks paired fields, takeaways, theme pairs, city IDs, list lengths, CJK characters in English text, exact glossary matches for standalone terms, map joins, page links, generated HTML and the offline inventory. It does not verify historical claims or remote sources.
4. Test [Tang](../html/history.html#era-tang) in EN, 中文 and EN+中. Search for `Three Departments and Six Ministries` or 三省六部制 in any mode. Check Enter, the pager, browser Back and the enlarged map. EN+中 shows parallel text and uses English for compact controls and image descriptions.
5. Open the page directly from disk and from an offline save. Both support the interactive timeline. With JavaScript disabled, all 20 periods are readable in English, the directory uses native section links and each map links directly to its SVG.
6. Follow the 1840 card in both directions. Check the modern period indicator after using the pager, tab keys and a link such as [the second period's events](../modern-history.html#events-1). Try a theme with a name, clear the theme, then repeat the pager and theme checks with JavaScript disabled.
