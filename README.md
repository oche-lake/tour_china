# Roots & Routes

Roots & Routes is a bilingual travel planner and cultural guide to China. Travelers can explore 200 places across 34 city guides, organize stops by day, and save the guide for offline use. They can also read about food, traditions, and history in English, Chinese, or both languages side by side.

![The Travel page with a searchable map of China beside the Beijing city guide, daily budget, and transit advice](docs/map-overview.jpg)

## Run locally

The repository includes the built pages. To preview them, start a Python 3 server from the project root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open the [home page](http://127.0.0.1:8000/) or go straight to the [Beijing guide](http://127.0.0.1:8000/html/travel.html?city=beijing#guides).

For live editing, VS Code’s **Go Live** previews the current files without offline caching. Use the Python server above to test **Save offline**.

### Try planning a day in Beijing

1. Save **Temple of Heaven** and **Jingshan Park** to day 1. Open **My trip**, change their order, and choose **Map this day**. The numbered stops show the visit order. For directions, follow a place’s Amap link.
2. Return to **My trip** and choose **Show driver** on a saved stop. The card shows the destination and address in Chinese and English, with pinyin for the address.
3. Select **Save offline** in the footer. Once it says **Saved offline ✓**, disconnect and open **Travel Advisory → Mandarin phrasebook → Getting around** to play a phrase. External links still need a connection.

## How it works

The site uses plain HTML, responsive CSS, and JavaScript. A [Python build script](scripts/build.py) turns [JSON data](data/) into static content that GitHub Pages can serve. The browser handles search, trip planning, and offline storage.

- **Bilingual search.** The build runs the [Ancient History renderer](js/history.js) with Node.js. The timeline stays readable without JavaScript. In the browser, search indexes both languages in the rendered HTML, so a reader using English can search for `郑和` without downloading the history data again.
- **Map loading.** Readers can filter attractions by province before the [SVG map](js/map.js) loads its boundaries. Choosing an attraction opens the map, places a pin at the coordinates in the guide and moves the matching stop to the top of the list. The map also loads when opened manually or when it comes into view on wide screens.
- **Culture galleries.** The build takes nine games in the order recorded in [the game selection](data/game-selection.json), which includes the source charts and ranks. The [Music page](html/culture.html) uses [artist and song rankings](data/song-popularity.json) based on NetEase and QQ Music comments and KuGou owner counts. Each playlist preserves the supplied ranking, including ties in the displayed scores. Open **How we rank music · Download data** to export the scores, platform counts, source links and recording notes as CSV files.
- **Trip edits across tabs.** The [planner](js/trip.js) stores place IDs by day in `localStorage`, so saved stops use the latest guide details. It rereads the trip before edits, uses Web Locks where available to serialize writes, and refreshes other tabs on `storage` events. Trips stay in the current browser profile.
- **Offline updates.** The [service worker](sw.js) checks cached files against hashes from the build. It copies unchanged files into a new cache and downloads missing or changed files. If installation fails, the previous saved guide remains available.

## Build and test

The [GitHub Actions workflow](.github/workflows/pages.yml) uses Python 3.12 and Node.js 24. From the project root, rebuild the pages and run the [repository checks](scripts/check.py) for translations, internal links, map data, and offline assets.

```sh
python3 scripts/build.py
python3 scripts/check.py
```

Install the browser test dependencies with npm, then run the [Playwright tests](tests/flows.spec.js).

```sh
npm ci
npx playwright install --only-shell chromium
npm test
```

Playwright starts its own server on port 4173. The Chromium tests cover trip edits across reloads and tabs, language and theme preferences, map filters, app category order, [culture galleries and downloads](tests/culture.spec.js), and offline access to the guides, artwork and phrasebook audio.

On pushes and pull requests, the workflow checks for stale generated files and tests the staged site. It deploys to GitHub Pages only after all checks pass on a push to `main`.

## Data and credits

[Travel data](docs/travel-data.md) · [History data](docs/history-data.md) · [Map sources and licenses](docs/map-data.txt) · [Illustrations](docs/desktop-images.md) · [Fonts](fonts/) · [Site credits](html/about.html)
