# Editing the history timeline

Edit [data/history.json](../data/history.json) to update the timeline. The build looks up city IDs in [data/cities.json](../data/cities.json) to create links to travel guides.

## What goes where

| Field in `history.json` | Purpose |
| --- | --- |
| `chapters` | Ordered historical groups with a date range, an editorial theme kept in the data, sources and a list of periods. A contemporary court can start earlier than the preceding entry. |
| `chapters[].periods` | Each entry has a permanent `id`, English and Chinese titles, a date label, overview, territory commentary, sources, map keys and events. An optional `city` references a travel guide ID. |
| `events` within a period | Each has a `date`, a `ruler` displayed in bold and a `description`. For a republic, a collective event or a traditional account, identify the relevant leader, institution or community. |
| `sites` | Named historical locations and approximate longitude and latitude. Periods list the locations to mark. |
| `regions` | Generalized shaded regions drawn with longitude and latitude pairs. A period can specify a separate legend using `regionLabels`, or flag selected `frontiers` for hatching. |
| `themes`, `reading`, `sources` | The textbook overview, common reading list and source library. The source keys in each period and chapter refer to this library. |

Use the [Three Kingdoms entry](../html/history.html#era-three-kingdoms) for links about Shu Han. Keep the period anchors stable.

## Editorial basis

The [Ministry of Education curriculum](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582345700037.pdf), [People’s Education Press](https://www.pep.com.cn/products/jc/czjks/201802/t20180227_1922743.shtml), [National Museum of China](https://www.chnmuseum.cn/portals/0/web/zt/gudai/default.html?d=123) and [chronology published by the central government liaison office](https://www.locpg.gov.cn/zggq/2014-01/04/c_125956418.htm) inform the sequence. Period reading lists also draw on Chinese government publications, local histories and museum records. The textbook overview reflects the emphasis of these materials. It cannot represent the beliefs of every family or historical community.

Early dates are conventional or approximate. Distinguish transmitted legend from archaeological findings. Some reigns have different start or end dates depending on whether the event was a change in title, the loss of a capital or the defeat of a final court. For example, Wu adopted its independent reign title in 222 and proclaimed an emperor in 229. The Southern Song court at Lin’an surrendered in 1276 and the last resistance at Yamen ended in 1279.

The [map source archive](../img/history/sources.zip) contains the background data and rendering scripts. Areas may combine changes over several reigns. Avoid representing diplomacy, temporary military expeditions or trade as permanent annexation. The modern entries use place markers to locate events.

## Rebuild and check

Run `python3 scripts/build.py` and `python3 scripts/check.py`. Rebuild the font subsets using the [font instructions](../README.md#fonts-and-responsive-images) when adding new characters. The build and checks run [the site's timeline renderer](../js/history.js) using Node.js or the JavaScriptCore shell on macOS. The tests check that the generated markup matches the data. They do not verify the contents or availability of remote links.

Try searches for 皇太极, Tang and 曹丕. Check the separate Three Kingdoms views, direct links, browser Back, mobile layout and a saved offline copy. With JavaScript disabled, every period remains in the document and the timeline links jump to each section.
