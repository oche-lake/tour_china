# Roots & Routes

A cultural discovery and trip planning website for Chinese Americans, families exploring their heritage and first-time visitors to China. Start with a dish or a family story, find the city on the map, then save a day of places to visit.

[Travel](html/travel.html) · [Apps and phrasebook](html/apps.html) · [Food](html/food.html) · [Culture](html/culture.html) · [History](html/history.html) · [Gallery](html/gallery.html)

![China travel map with a searchable list of provinces and city pins](docs/map-overview.jpg)

On screens at least 1100px wide, the map and guide appear side by side above the destination cards. Select a pin to change the guide without moving the page. Use the moon or sun button in the header to switch themes. On mobile, it sits beside the language switch above the navigation bar. The browser remembers the choice.

[Desktop home](docs/desktop-preview.jpg) · [Dark theme](docs/night-preview.jpg)

## Explore a period

[Ancient History](html/history.html) follows 20 periods from the origins of civilization to the Qing before 1840. The timeline includes 60 ruler entries, 98 events and 20 maps. Six periods also have estimates of peak area with notes on how the estimates differ.

Choose **EN**, **中文** or **EN+中** to read in English, Chinese or both. Search in either language for a dynasty, ruler, region or event. Try [Three Kingdoms](html/history.html#era-three-kingdoms) to compare Wei, Shu Han and Wu, or search for Zheng He or 郑和. With JavaScript disabled, the complete English timeline and map links remain available. [Modern History](modern-history.html) continues from 1840 in a separate reader.

[Desktop preview](docs/history-desktop.jpg) · [Mobile preview](docs/history-mobile.jpg) · [History data notes](docs/history-data.md)

## Plan a day

1. Open **Travel → City guides**. Explore 200 attractions across all 34 mapped regions. Each region has five core stops. Another 30 editor’s picks include the reasons for choosing them and links to the research. Use **Provinces** to search by region, city or attraction in English or Chinese.
2. Save a few stops to a day. In **My trip**, reorder stops, move them to another day, or choose **Map this day**. The numbered lines show visit order. Use the Amap links for directions.
3. Tap **Show driver** for the Chinese destination and address, pinyin and English. The card also works from the saved itinerary.
4. In **Apps**, open a category to find official downloads, or close the entire list to go straight to the [departure checklist](html/apps.html#checklist) and [Mandarin phrasebook](html/apps.html#phrases). The checklist keeps your progress when you switch between English, Chinese and bilingual mode. On desktop, the sidebar highlights the section you’re reading.

[Apps on desktop](docs/apps-desktop-preview.jpg) · [Mobile navigation](docs/apps-mobile-preview.jpg) · [Chinese checklist](docs/checklist-mobile-zh.jpg)

<img src="docs/map-mobile-preview.jpg" width="31%" alt="Sichuan with local boundaries and Chengdu selected"> <img src="docs/day-route.jpg" width="31%" alt="A day in Suzhou with three numbered stops"> <img src="docs/driver-card.jpg" width="31%" alt="Full-screen address card for People’s Park in Chengdu">

## Take the guide offline

On HTTPS or localhost, choose **Save offline** in the footer, checklist or trip planner. Wait for **Saved offline ✓** before disconnecting. The offline copy includes all nine pages, both languages of Ancient History, the maps, illustrations, app icons, fonts and audio. The browser can install the site from its menu or add it to the Home Screen. External searches, app stores and linked sources still need a connection.

Trips and checklist progress stay in the current browser’s local storage. Offline files live in Cache Storage. Clearing site data removes both. There is no account, analytics service, API key or server database.

## Run locally

The checked-in site uses plain HTML, CSS and JavaScript. From the repository root run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit [localhost](http://127.0.0.1:8000/). Opening `index.html` directly also supports reading guides and exploring the map. Service workers need HTTPS or localhost. Without JavaScript, all 34 guides are available as expandable sections and the full history timeline remains readable.

![Chengdu city guide with Sichuan on the map and six place cards](docs/city-guides.jpg)

## Edit and publish

- [data/cities.json](data/cities.json) contains the array of city guides and attractions. Keep IDs stable so saved trips survive updates. See the [travel editing notes](docs/travel-data.md).
- [data/history.json](data/history.json) contains the ordered `dynasties` array with `territory`, `emperors` and `core_events`. Each source field displayed in the timeline has a parallel `_en` field. Match the original `dynasty` and `period` strings exactly to [data/history-maps.json](data/history-maps.json) for map labels and optional `area_km2` estimates.
- [data/glossary.json](data/glossary.json) lists standard English names and pinyin for 60 Chinese terms. See the [history editing notes](docs/history-data.md) for the complete schema and translation checks. [data/modern_history.json](data/modern_history.json) supplies the separate modern reader.

After editing site files, run the standard-library Python build and checks from the project root.

```sh
python3 scripts/build.py
python3 scripts/check.py
```

The build uses Node.js to run `js/history.js` and generate the bilingual timeline in `html/history.html`. It refreshes the local data and no-JavaScript sections in `modern-history.html` and `html/travel.html`, compresses the two travel map datasets into `data/map.json.gz` and versions the service worker’s file list in `offline-assets.js`. Keep the generated files with the website when publishing.

Serve the repository root as a static site. Page links, the manifest and service worker use relative paths. Canonical and social preview URLs assume [the project’s GitHub Pages address](https://oche-lake.github.io/tour_china/). Change those URLs in the nine HTML files if hosting elsewhere.

To check a release, open Travel in a fresh browser profile, select a region by name, plan two days and reload. Save offline, turn off networking and reopen a city link such as `html/travel.html?city=chengdu#map`. Confirm the route, driver card, checklist and audio still work.

## Fonts and responsive images

The site serves local Noto Sans SC and Noto Serif SC subsets for Chinese, and a subset of Playfair Display named Routes Display for desktop headings. The [font directory](fonts/) includes each license. If you add characters outside the current subsets, the browser uses local fallbacks. To refresh the subsets, put the variable fonts from [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc), [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) and [Playfair Display](https://github.com/google/fonts/tree/main/ofl/playfairdisplay) in one directory. Include the Playfair italic. Name each file after its family without spaces, such as `NotoSerifSC.ttf`, `PlayfairDisplay-Italic.ttf` and `PlayfairDisplay-OFL.txt`. With FontTools and Brotli installed, run `python3 scripts/fonts.py /path/to/fonts` before the normal build.

Card images use a 1× WebP and an 828 × 616 WebP selected through `srcset`. The larger files were exported from the original lossless illustration sheet. Each source tile has 414 × 308 pixels of detail.

## Credits and limits

The [About page](html/about.html) lists the cultural references and app publishers. See [map sources and licenses](docs/map-data.txt) and [illustration notes](docs/desktop-images.md). Mandarin audio was synthesized locally with [MeloTTS](https://github.com/myshell-ai/MeloTTS) through [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx).

Boundaries and stop locations are approximate. Daily budgets are planning estimates per traveler for food, local transport and admissions. Confirm the exact gate, opening hours and booking rules directly with the venue.
